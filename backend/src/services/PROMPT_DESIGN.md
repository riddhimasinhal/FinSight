# Prompt Engineering — FinSight LLM Layer

## System Prompt Design

The FINANCIAL_HEALTH_SYSTEM_PROMPT in llmService.js follows these prompt engineering principles:

### 1. Persona definition
Assigning an expert role ("certified fiduciary personal finance advisor") anchors
the model's tone, vocabulary, and reasoning style before any user content arrives.

### 2. Behavioural constraints
Explicit safety instruction: "Never recommend unverified high-risk financial
instruments." Constraints embedded in the system prompt are harder to override
than user-turn instructions.

### 3. Output format instruction
"Format your final response as valid JSON matching the requested schema" — telling
the model the exact output shape reduces post-processing failures and allows a
JSON.parse() extraction path with a regex safety net.

### 4. Context injection (few-shot style)
The user turn injects structured contextData as a JSON block:
`json
{
  "transactions": [...],
  "budgets": [...],
  "ragChunks": [...],
  "householdSummary": {...}
}
`
This gives the model grounded, verifiable data rather than asking it to hallucinate
numbers, making recommendations more accurate and auditable.

### 5. Tone instruction
"encouraging, objective, professional, data-driven" — multi-adjective tone guidance
steers the model away from alarmist or overly casual language.

## Structured Output Contract

Every response is expected to match:
`json
{
  "title": "string",
  "summary": "string",
  "recommendations": ["string"],
  "categoryBreakdown": { "category": number },
  "potentialSavings": number
}
`

The mockDeterministicInsight() fallback returns the same shape, ensuring
consuming code (gentService.js, frontend) never needs to branch on whether
the response was live or mocked.

## Improvement Opportunities
- Add few-shot examples for edge cases (zero transactions, negative net worth)
- Chain-of-thought: ask the model to reason step-by-step before outputting JSON
- Prompt versioning: store prompt templates in a config file for A/B testing