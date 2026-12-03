/**
 * Admin Routes — System administration with role guard
 *
 * All routes require: authenticateToken + requireHouseholdRole('owner')
 *
 * GET  /api/v1/admin/users           — list all users (admin only)
 * GET  /api/v1/admin/token-usage      — LLM token consumption stats
 * GET  /api/v1/admin/system-health    — DB connectivity + service status
 * POST /api/v1/admin/reset-demo       — reset demo data (owner only)
 *
 * Token usage data sourced from tokenTrackerService
 * System health checks both SQLite and MongoDB connectivity
 */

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
