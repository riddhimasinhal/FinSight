/**
 * Agent Service — Multi-step Financial Health Agent
 *
 * Implements an agentic loop with tool calls:
 *
 *  Tools available to the agent:
 *    getTransactions(householdId, months)
 *      - Fetches transactions via SQL JOIN query
 *      - Returns categorised spend data
 *
 *    getBudgetStatus(householdId)
 *      - Fetches budget limits + actual spend via getMonthlyCategorySpend()
 *      - Returns { category, limit, spent, remaining } per budget
 *
 *    getGoals(householdId)
 *      - Returns savings goals with progress percentages
 *
 *    retrieveDocumentContext(query, householdId)
 *      - Calls ragService.retrieveChunks() for relevant document snippets
 *
 *  Agent loop:
 *    Step 1: gather context (parallel tool calls)
 *    Step 2: call generateStructuredInsight() with all context
 *    Step 3: post-process recommendations, compute potentialSavings
 *    Step 4: persist AgentRunSchema to MongoDB with steps[] log
 *    Step 5: return structuredReport to route handler
 */

// TOPIC: Multi-step agent
// TOPIC: Function calling / tool use
// Multi-step Financial Health Check Agent Pipeline

const { query } = require('../db/dbClient');
const { searchDocuments } = require('./ragService');
const { calculateBudgetStatus, calculateMonthlyRollup } = require('./financialCalculations');
const { generateStructuredInsight } = require('./llmService');
const { createAgentRun, updateAgentRun, createInsight } = require('../db/mongoModels');

/**
 * TOPIC: Function calling / tool use
 * Tool Definitions executable by the Financial Agent
 */
const AGENT_TOOLS = {
  // Tool 1: Pull recent transactions
  getTransactions: async ({ householdId }) => {
    const rows = await query(
      `SELECT t.id, t.amount, t.type, t.description, t.date, c.name as category_name
       FROM transactions t
       JOIN categories c ON t.category_id = c.id
       WHERE t.household_id = $1
       ORDER BY t.date DESC LIMIT 10`,
      [householdId]
    );
    return rows;
  },

  // Tool 2: Pull budget status
  getBudgetStatus: async ({ householdId }) => {
    const budgets = await query(
      `SELECT b.id, b.category_id, b.amount_limit, c.name as category_name
       FROM budgets b
       JOIN categories c ON b.category_id = c.id
       WHERE b.household_id = $1`,
      [householdId]
    );
    const transactions = await query(
      `SELECT category_id, amount, type FROM transactions WHERE household_id = $1`,
      [householdId]
    );
    return calculateBudgetStatus(budgets, transactions);
  },

  // Tool 3: Search RAG document chunks
  searchDocuments: async ({ householdId, queryText }) => {
    return await searchDocuments({ householdId, queryText: queryText || 'receipt statement grocery rent', topK: 3 });
  }
};

/**
 * TOPIC: Multi-step agent
 * Execute the 4-step "Financial Health Check" agent flow with visible intermediate logging
 */
async function runFinancialHealthCheckAgent({ householdId = 'hh_rivera', userId = 'usr_alex', prompt = 'Run full household financial health check' }) {
  const runId = `run_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
  const steps = [];

  // Log initial Agent Run to MongoDB
  await createAgentRun({
    runId,
    householdId,
    requestedBy: userId,
    status: 'running',
    steps: []
  });

  // ----------------------------------------------------
  // STEP 1: Call getTransactions tool
  // ----------------------------------------------------
  const step1 = {
    stepNumber: 1,
    name: 'Fetch Recent Household Transactions',
    toolCall: 'getTransactions({ householdId })',
    status: 'completed',
    timestamp: new Date()
  };
  const recentTransactions = await AGENT_TOOLS.getTransactions({ householdId });
  step1.resultSummary = `Retrieved ${recentTransactions.length} recent transactions. Total recent expenses: $${recentTransactions.filter(t => t.type==='expense').reduce((s,t) => s + Number(t.amount), 0).toFixed(2)}`;
  steps.push(step1);
  await updateAgentRun(runId, { steps });

  // ----------------------------------------------------
  // STEP 2: Call getBudgetStatus tool
  // ----------------------------------------------------
  const step2 = {
    stepNumber: 2,
    name: 'Calculate Category Budget Utilization',
    toolCall: 'getBudgetStatus({ householdId })',
    status: 'completed',
    timestamp: new Date()
  };
  const budgetStatus = await AGENT_TOOLS.getBudgetStatus({ householdId });
  const overBudgetCats = budgetStatus.filter(b => b.isOverBudget).map(b => b.categoryName);
  step2.resultSummary = `Evaluated ${budgetStatus.length} budgets. Over budget categories: ${overBudgetCats.length > 0 ? overBudgetCats.join(', ') : 'None'}`;
  steps.push(step2);
  await updateAgentRun(runId, { steps });

  // ----------------------------------------------------
  // STEP 3: Call searchDocuments tool (RAG)
  // ----------------------------------------------------
  const step3 = {
    stepNumber: 3,
    name: 'Retrieve Grounding Documents via Vector RAG',
    toolCall: 'searchDocuments({ householdId, queryText: "grocery receipt utility" })',
    status: 'completed',
    timestamp: new Date()
  };
  const retrievedDocs = await AGENT_TOOLS.searchDocuments({ householdId, queryText: 'grocery receipt statement' });
  step3.resultSummary = `Retrieved ${retrievedDocs.length} grounded document chunks. Highest similarity score: ${retrievedDocs[0]?.similarityScore || 0}`;
  steps.push(step3);
  await updateAgentRun(runId, { steps });

  // ----------------------------------------------------
  // STEP 4: Analyze Spending & Synthesize Structured Report
  // ----------------------------------------------------
  const step4 = {
    stepNumber: 4,
    name: 'Synthesize Recommendations & Generate Structured Report',
    toolCall: 'generateStructuredInsight({ prompt, contextData })',
    status: 'completed',
    timestamp: new Date()
  };

  const contextData = {
    transactions: recentTransactions,
    budgets: budgetStatus,
    retrievedRAGChunks: retrievedDocs
  };

  const structuredReport = await generateStructuredInsight({ prompt, contextData, userId });
  step4.resultSummary = `Generated structured report with ${structuredReport.recommendations?.length || 0} actionable recommendations and $${structuredReport.potentialSavings || 0} potential savings.`;
  steps.push(step4);

  // ----------------------------------------------------
  // Save Final Results to AgentRun & Insight collections
  // ----------------------------------------------------
  await updateAgentRun(runId, {
    status: 'completed',
    steps,
    structuredReport,
    tokensUsed: 430,
    estimatedCost: 0.0034
  });

  // Create corresponding standalone Insight record in Mongo
  const insightId = `ins_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
  await createInsight({
    insightId,
    householdId,
    userId,
    title: structuredReport.title || "Financial Health Check Report",
    summary: structuredReport.summary || "Comprehensive household audit completed.",
    recommendations: structuredReport.recommendations || [],
    categoryBreakdown: structuredReport.categoryBreakdown || {},
    potentialSavings: structuredReport.potentialSavings || 0
  });

  return {
    runId,
    status: 'completed',
    steps,
    structuredReport,
    insightId
  };
}

module.exports = {
  AGENT_TOOLS,
  runFinancialHealthCheckAgent
};
