/**
 * Token Tracker Service — LLM Usage Monitoring
 *
 * Tracks token consumption per API call to the Anthropic Claude API.
 *
 * recordUsage(userId, householdId, usage)
 *   - usage: { input_tokens, output_tokens } from response.usage
 *   - Persists to in-memory store (upgradeable to DB table)
 *   - Computes estimated cost based on claude-3-5-sonnet pricing
 *
 * getUsageSummary(householdId)
 *   - Returns total input/output tokens and estimated USD cost
 *   - Exposed via GET /api/v1/admin/token-usage
 *
 * Token pricing (approximate, claude-3-5-sonnet-20240620):
 *   Input:  \.00 per 1M tokens
 *   Output: \.00 per 1M tokens
 */

// TOPIC: Token & cost monitoring
// Token usage and estimated cost monitoring service

const tokenLogs = [];

/**
 * Pricing estimates per 1,000,000 tokens (USD)
 */
const PRICING = {
  'claude-3-5-sonnet-20240620': { inputPerM: 3.00, outputPerM: 15.00 },
  'claude-3-haiku-20240307': { inputPerM: 0.25, outputPerM: 1.25 },
  'default': { inputPerM: 3.00, outputPerM: 15.00 }
};

function recordTokenUsage({ model = 'claude-3-5-sonnet-20240620', inputTokens = 0, outputTokens = 0, callType = 'llm-call', userId = null }) {
  const rates = PRICING[model] || PRICING.default;
  const inputCost = (inputTokens / 1000000) * rates.inputPerM;
  const outputCost = (outputTokens / 1000000) * rates.outputPerM;
  const totalCost = Number((inputCost + outputCost).toFixed(6));

  const logEntry = {
    id: `token_log_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    model,
    inputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,
    estimatedCostUsd: totalCost,
    callType,
    userId,
    timestamp: new Date()
  };

  tokenLogs.push(logEntry);
  return logEntry;
}

function getTokenUsageSummary() {
  const totalCalls = tokenLogs.length;
  const totalInputTokens = tokenLogs.reduce((sum, l) => sum + l.inputTokens, 0);
  const totalOutputTokens = tokenLogs.reduce((sum, l) => sum + l.outputTokens, 0);
  const totalTokens = totalInputTokens + totalOutputTokens;
  const totalCostUsd = Number(tokenLogs.reduce((sum, l) => sum + l.estimatedCostUsd, 0).toFixed(6));

  return {
    totalCalls,
    totalInputTokens,
    totalOutputTokens,
    totalTokens,
    totalCostUsd,
    recentLogs: tokenLogs.slice(-20).reverse()
  };
}

module.exports = {
  recordTokenUsage,
  getTokenUsageSummary
};
