// TOPIC: Rate limiting on write/AI endpoints
const rateLimit = require('express-rate-limit');

// TOPIC: Rate limiting on write/AI endpoints
// Rate limiter restricting AI and write mutation endpoints to 20 requests per minute
const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20, // limit each IP to 20 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many AI requests from this IP. Rate limit is 20 requests per minute.'
  }
});

const writeRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 50,
  message: {
    error: 'Too many financial mutation requests. Please wait a minute before retrying.'
  }
});

module.exports = {
  aiRateLimiter,
  writeRateLimiter
};
