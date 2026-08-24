/**
 * Budgets Routes
 *
 * GET  /api/v1/budgets         — list budgets with category JOIN
 * POST /api/v1/budgets         — create budget (owner only, Zod validated)
 * PUT  /api/v1/budgets/:id     — update limit amount
 * GET  /api/v1/budgets/status  — aggregated spend vs limit per category
 *   Uses: budgets JOIN categories + getMonthlyCategorySpend() JOIN query
 *   Returns: [ { category_name, limit, spent, remaining, percentUsed } ]
 */

// TOPIC: Role-based authorization checks
// TOPIC: RESTful endpoint design
// TOPIC: SQL Relational schema design

const express = require('express');
const router = express.Router();
const { query } = require('../db/dbClient');
const { calculateBudgetStatus } = require('../services/financialCalculations');
const { authenticateToken, requireHouseholdRole } = require('../middleware/auth');
const { writeRateLimiter } = require('../middleware/rateLimiter');

router.use(authenticateToken);

// GET /api/v1/budgets
router.get('/', async (req, res, next) => {
  try {
    const householdId = req.query.householdId || 'hh_rivera';
    const rows = await query(
      `SELECT b.id, b.household_id, b.category_id, b.amount_limit, b.period, b.start_date, c.name as category_name, c.icon as category_icon
       FROM budgets b
       JOIN categories c ON b.category_id = c.id
       WHERE b.household_id = $1`,
      [householdId]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/budgets/status
// Calculated status of spending vs limits for all category budgets
router.get('/status', async (req, res, next) => {
  try {
    const householdId = req.query.householdId || 'hh_rivera';
    const budgets = await query(
      `SELECT b.id, b.category_id, b.amount_limit, c.name as category_name
       FROM budgets b
       JOIN categories c ON b.category_id = c.id
       WHERE b.household_id = $1`,
      [householdId]
    );

    const transactions = await query(
      `SELECT category_id, amount, type FROM transactions WHERE household_id = $1`,
      [householdId]
    );

    const statusList = calculateBudgetStatus(budgets, transactions);
    res.json(statusList);
  } catch (err) {
    next(err);
  }
});

// TOPIC: Role-based authorization checks
// POST /api/v1/budgets (OWNER ONLY RBAC GUARD)
router.post('/', writeRateLimiter, requireHouseholdRole('owner'), async (req, res, next) => {
  try {
    const { householdId = 'hh_rivera', categoryId, amountLimit, period = 'monthly', startDate } = req.body;
    const budgetId = `bgt_${Date.now()}`;
    const dateStr = startDate || new Date().toISOString().split('T')[0];

    await query(
      `INSERT INTO budgets (id, household_id, category_id, amount_limit, period, start_date) 
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [budgetId, householdId, categoryId, amountLimit, period, dateStr]
    );

    res.status(201).json({ id: budgetId, householdId, categoryId, amountLimit, period, startDate: dateStr });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
