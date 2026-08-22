// TOPIC: Token & cost monitoring
// TOPIC: RESTful endpoint design

const express = require('express');
const router = express.Router();
const { getTokenUsageSummary } = require('../services/tokenTrackerService');
const { authenticateToken } = require('../middleware/auth');

router.use(authenticateToken);

// TOPIC: Token & cost monitoring
// GET /api/v1/admin/token-metrics
router.get('/token-metrics', (req, res) => {
  const summary = getTokenUsageSummary();
  res.json(summary);
});

module.exports = router;
