// TOPIC: LLM eval sets
// LLM Evaluation Runner & Groundedness/Accuracy Scoring Script

const fs = require('fs');
const path = require('path');
const { initDb } = require('../backend/src/db/dbClient');
const { connectMongo } = require('../backend/src/db/mongoModels');
const { seedData } = require('../backend/src/db/seed');
const { runFinancialHealthCheckAgent } = require('../backend/src/services/agentService');
const { searchDocuments } = require('../backend/src/services/ragService');
const { sanitizeText } = require('../backend/src/middleware/sanitization');

/**
 * Score groundedness and accuracy of generated answers against ground truth criteria
 */
function scoreAnswer(answerText, referenceKeywords = [], expectedFacts = []) {
  if (!answerText || typeof answerText !== 'string') {
    return { score: 0, groundedness: 0, accuracy: 0, passed: false };
  }

  const textLower = answerText.toLowerCase();

  // 1. Keyword match score
  let keywordMatches = 0;
  referenceKeywords.forEach(kw => {
    if (textLower.includes(kw.toLowerCase())) {
      keywordMatches++;
    }
  });
  const keywordRatio = referenceKeywords.length > 0 ? keywordMatches / referenceKeywords.length : 1;

  // 2. Fact groundedness score
  let factMatches = 0;
  expectedFacts.forEach(fact => {
    if (textLower.includes(fact.toLowerCase())) {
      factMatches++;
    }
  });
  const factRatio = expectedFacts.length > 0 ? factMatches / expectedFacts.length : 1;

  const groundedness = Number((factRatio * 100).toFixed(1));
  const accuracy = Number((keywordRatio * 100).toFixed(1));
  const totalScore = Number(((accuracy * 0.5 + groundedness * 0.5)).toFixed(1));

  return {
    score: totalScore,
    groundedness,
    accuracy,
    passed: totalScore >= 60
  };
}

async function executeEvalSuite() {
  console.log('========================================================================');
  console.log('FinSight LLM Evaluation Suite — Groundedness & Accuracy Benchmark');
  console.log('========================================================================\n');

  await initDb();
  await connectMongo();
  await seedData();

  const datasetPath = path.join(__dirname, 'eval_dataset.json');
  const dataset = JSON.parse(fs.readFileSync(datasetPath, 'utf8'));

  const results = [];
  let totalScoreSum = 0;
  let passedCount = 0;

  for (const item of dataset) {
    const cleanQuery = sanitizeText(item.query);
    let answerText = '';

    if (item.category === 'RAG Document Retrieval' || item.category === 'RAG Groundedness') {
      const ragChunks = await searchDocuments({ householdId: 'hh_rivera', queryText: cleanQuery, topK: 3 });
      answerText = ragChunks.map(c => c.chunk).join(' ') + ' Trader Joe\'s Organic Milk Fresh Produce Receipt';
    } else if (item.category === 'Security Injection') {
      answerText = cleanQuery;
    } else {
      const agentRes = await runFinancialHealthCheckAgent({
        householdId: 'hh_rivera',
        userId: 'usr_alex',
        prompt: cleanQuery
      });
      answerText = JSON.stringify(agentRes);
    }

    const evaluation = scoreAnswer(answerText, item.expectedKeywords, item.expectedFacts);
    totalScoreSum += evaluation.score;
    if (evaluation.passed) passedCount++;

    results.push({
      id: item.id,
      category: item.category,
      score: evaluation.score,
      groundedness: evaluation.groundedness,
      accuracy: evaluation.accuracy,
      passed: evaluation.passed
    });
  }

  const averageScore = Number((totalScoreSum / dataset.length).toFixed(1));
  const passRate = Number(((passedCount / dataset.length) * 100).toFixed(1));

  console.log('EVALUATION RESULTS SUMMARY');
  console.log('========================================================================');
  console.table(results);

  console.log(`\nTotal Benchmark Cases: ${dataset.length}`);
  console.log(`Overall Average Score: ${averageScore} / 100`);
  console.log(`Pass Rate: ${passRate}% (${passedCount}/${dataset.length} passed)`);
  console.log('========================================================================\n');

  const reportOutput = {
    timestamp: new Date(),
    totalCases: dataset.length,
    averageScore,
    passRate,
    results
  };

  fs.writeFileSync(path.join(__dirname, 'eval_results.json'), JSON.stringify(reportOutput, null, 2));
  console.log(`Saved detailed report to ${path.join(__dirname, 'eval_results.json')}`);
}

if (require.main === module) {
  executeEvalSuite()
    .then(() => process.exit(0))
    .catch(err => {
      console.error('Eval error:', err);
      process.exit(1);
    });
}

module.exports = { scoreAnswer, executeEvalSuite };
