/**
 * Goals Routes — Savings Goals CRUD
 *
 * GET  /api/v1/goals          — list goals for household
 * POST /api/v1/goals          — create goal { name, targetAmount, deadline }
 * PUT  /api/v1/goals/:id      — update currentAmount or target
 * DELETE /api/v1/goals/:id   — remove goal
 *
 * Progress calculation:
 *   percentComplete = (currentAmount / targetAmount) * 100
 *   daysRemaining   = Math.ceil((deadline - now) / 86400000)
 *   onTrack         = projectedSavings >= targetAmount by deadline
 */

// TOPIC: RESTful endpoint design
// TOPIC: SQL Relational schema design

const express = require('express');
const router = express.Router();
const { query } = require('../db/dbClient');
const { calculateGoalProgress } = require('../services/financialCalculations');
const { authenticateToken } = require('../middleware/auth');

router.use(authenticateToken);

// GET /api/v1/goals
router.get('/', async (req, res, next) => {
  try {
    const householdId = req.query.householdId || 'hh_rivera';
    const rows = await query('SELECT * FROM goals WHERE household_id = $1 ORDER BY created_at DESC', [householdId]);
    
    const goalsWithProgress = rows.map(goal => {
      const progress = calculateGoalProgress(goal, 300);
      return { ...goal, progress };
    });

    res.json(goalsWithProgress);
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/goals
router.post('/', async (req, res, next) => {
  try {
    const { householdId = 'hh_rivera', title, targetAmount, currentAmount = 0, deadline } = req.body;
    const goalId = `goal_${Date.now()}`;

    await query(
      'INSERT INTO goals (id, household_id, title, target_amount, current_amount, deadline) VALUES ($1, $2, $3, $4, $5, $6)',
      [goalId, householdId, title, targetAmount, currentAmount, deadline || null]
    );

    res.status(201).json({ id: goalId, householdId, title, targetAmount, currentAmount, deadline });
  } catch (err) {
    next(err);
  }
});

// PUT /api/v1/goals/:goalId
router.put('/:goalId', async (req, res, next) => {
  try {
    const { goalId } = req.params;
    const { currentAmount } = req.body;

    await query('UPDATE goals SET current_amount = $1 WHERE id = $2', [currentAmount, goalId]);
    res.json({ id: goalId, currentAmount, message: 'Goal progress updated' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
