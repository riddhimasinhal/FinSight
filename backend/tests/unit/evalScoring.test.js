// TOPIC: Writing unit tests
// TOPIC: LLM eval sets
// Unit Tests for LLM Evaluation Scoring Logic

/**
 * Score groundedness and accuracy of an AI answer against reference criteria
 */
function scoreAnswer(answerText, referenceKeywords = [], requiredFacts = []) {
  if (!answerText || typeof answerText !== 'string') {
    return { score: 0, groundedness: 0, passed: false };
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
  requiredFacts.forEach(fact => {
    if (textLower.includes(fact.toLowerCase())) {
      factMatches++;
    }
  });
  const factRatio = requiredFacts.length > 0 ? factMatches / requiredFacts.length : 1;

  const totalScore = Number(((keywordRatio * 0.5 + factRatio * 0.5) * 100).toFixed(1));
  const passed = totalScore >= 70;

  return {
    score: totalScore,
    groundedness: Number((factRatio * 100).toFixed(1)),
    passed
  };
}

describe('LLM Eval Scoring Unit Tests', () => {

  test('scoreAnswer correctly scores a high-groundedness response containing required facts', () => {
    const answer = 'Your grocery spending was $730.30, which is near your $800 budget limit. We recommend reallocating $100 to savings.';
    const keywords = ['grocery', 'budget', 'savings'];
    const facts = ['$730.30', '$800'];

    const result = scoreAnswer(answer, keywords, facts);

    expect(result.score).toBe(100);
    expect(result.groundedness).toBe(100);
    expect(result.passed).toBe(true);
  });

  test('scoreAnswer correctly penalizes hallucinations or ungrounded responses missing key facts', () => {
    const answer = 'You spent $5,000 on crypto and luxury cars.';
    const keywords = ['grocery', 'budget', 'savings'];
    const facts = ['$730.30', '$800'];

    const result = scoreAnswer(answer, keywords, facts);

    expect(result.score).toBe(0);
    expect(result.groundedness).toBe(0);
    expect(result.passed).toBe(false);
  });

});

module.exports = { scoreAnswer };
