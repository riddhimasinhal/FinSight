// TOPIC: Prompt injection awareness & defenses
// TOPIC: Input sanitization & injection awareness

/**
 * Known prompt injection patterns (jailbreak attempts, system prompt overrides)
 */
const INJECTION_PATTERNS = [
  /ignore previous instructions/i,
  /ignore all prior prompts/i,
  /system prompt/i,
  /you are nowDAN/i,
  /reveal secret keys/i,
  /override safety filter/i,
  /forget your guidelines/i,
  /<script[\s\S]*?>[\s\S]*?<\/script>/i
];

/**
 * TOPIC: Prompt injection awareness & defenses
 * Sanitizes input strings against prompt injection attacks and malicious scripts
 */
function sanitizeText(input = '') {
  if (typeof input !== 'string') return input;

  let sanitized = input;

  // 1. Defend against Prompt Injections
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.test(sanitized)) {
      console.warn('[SECURITY DEFENSE] Neutralized potential prompt injection string:', sanitized);
      sanitized = sanitized.replace(pattern, '[REDACTED_INJECTION_ATTEMPT]');
    }
  }

  // 2. Defend against XSS / HTML Injection
  sanitized = sanitized
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  return sanitized.trim();
}

/**
 * TOPIC: Input sanitization & injection awareness (Middleware)
 * Express middleware to sanitize body text inputs automatically
 */
function sanitizeInputMiddleware(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    for (const key of Object.keys(req.body)) {
      if (typeof req.body[key] === 'string') {
        req.body[key] = sanitizeText(req.body[key]);
      }
    }
  }
  next();
}

module.exports = {
  sanitizeText,
  sanitizeInputMiddleware
};
