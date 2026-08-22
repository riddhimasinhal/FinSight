// TOPIC: Multi-step agent
// TOPIC: Function calling / tool use
// TOPIC: Streaming responses
// TOPIC: Rate limiting on write/AI endpoints
// TOPIC: Structured outputs

const express = require('express');
const router = express.Router();
const { runFinancialHealthCheckAgent } = require('../services/agentService');
const { streamInsightResponse } = require('../services/llmService');
const { getAgentRunsByHousehold, getInsightsByHousehold } = require('../db/mongoModels');
const { authenticateToken } = require('../middleware/auth');
const { aiRateLimiter } = require('../middleware/rateLimiter');
const { sanitizeText } = require('../middleware/sanitization');

router.use(authenticateToken);

// TOPIC: Multi-step agent & Rate limiting on write/AI endpoints
// POST /api/v1/ai/agent/health-check
// Triggers the 4-step Financial Health Check Agent
router.post('/agent/health-check', aiRateLimiter, async (req, res, next) => {
  try {
    const householdId = req.body.householdId || 'hh_rivera';
    const userId = req.user?.userId || 'usr_alex';
    const prompt = sanitizeText(req.body.prompt || 'Run complete household financial health audit');

    const agentResult = await runFinancialHealthCheckAgent({
      householdId,
      userId,
      prompt
    });

    res.status(200).json(agentResult);
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/ai/agent/runs
// Fetch logs of multi-step agent executions from Mongo agent_runs collection
router.get('/agent/runs', async (req, res, next) => {
  try {
    const householdId = req.query.householdId || 'hh_rivera';
    const runs = await getAgentRunsByHousehold(householdId);
    res.json(runs);
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/ai/insights
// Fetch standalone AI-generated insight logs from Mongo insights collection
router.get('/insights', async (req, res, next) => {
  try {
    const householdId = req.query.householdId || 'hh_rivera';
    const insights = await getInsightsByHousehold(householdId);
    res.json(insights);
  } catch (err) {
    next(err);
  }
});

// TOPIC: Streaming responses
// POST /api/v1/ai/stream-insight
// Streams LLM output token-by-token using Server-Sent Events (SSE)
router.post('/stream-insight', aiRateLimiter, async (req, res, next) => {
  try {
    const { prompt = 'Analyze my spending trends', contextData = {} } = req.body;
    const userId = req.user?.userId || 'usr_alex';
    const cleanPrompt = sanitizeText(prompt);

    await streamInsightResponse({
      prompt: cleanPrompt,
      contextData,
      res,
      userId
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
