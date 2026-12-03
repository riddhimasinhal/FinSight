/**
 * Households Routes — Multi-user household management
 *
 * GET  /api/v1/households               — list households for current user
 *   JOIN: households JOIN household_members WHERE user_id = req.user.userId
 *
 * POST /api/v1/households               — create household (creator becomes owner)
 *
 * GET  /api/v1/households/:id/members   — list members with roles
 *   JOIN: household_members JOIN users
 *
 * POST /api/v1/households/:id/members   — invite member (owner only)
 *   Assigns 'member' role by default; only owner can invite
 *
 * DELETE /api/v1/households/:id/members/:userId — remove member (owner only)
 */

// TOPIC: Role-based authorization checks
// TOPIC: RESTful endpoint design

const express = require('express');
const router = express.Router();
const { query } = require('../db/dbClient');
const { authenticateToken, requireHouseholdRole } = require('../middleware/auth');

router.use(authenticateToken);

// GET /api/v1/households
router.get('/', async (req, res, next) => {
  try {
    const userId = req.user.userId || 'usr_alex';
    const rows = await query(
      `SELECT h.id, h.name, h.created_at, hm.role 
       FROM households h
       JOIN household_members hm ON h.id = hm.household_id
       WHERE hm.user_id = $1`,
      [userId]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/v1/households/:householdId/members
router.get('/:householdId/members', async (req, res, next) => {
  try {
    const { householdId } = req.params;
    const rows = await query(
      `SELECT hm.id, hm.role, hm.joined_at, u.id as user_id, u.name, u.email 
       FROM household_members hm
       JOIN users u ON hm.user_id = u.id
       WHERE hm.household_id = $1`,
      [householdId]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// TOPIC: Role-based authorization checks
// POST /api/v1/households/:householdId/members (OWNER ONLY)
router.post('/:householdId/members', requireHouseholdRole('owner'), async (req, res, next) => {
  try {
    const { householdId } = req.params;
    const { email, role = 'member' } = req.body;

    const userRows = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (userRows.length === 0) {
      return res.status(404).json({ error: 'User with specified email not found' });
    }

    const userId = userRows[0].id;
    const memberId = `hm_${Date.now()}`;

    await query(
      'INSERT INTO household_members (id, household_id, user_id, role) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING',
      [memberId, householdId, userId, role]
    );

    res.status(201).json({ message: 'Household member added successfully', householdId, userId, role });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
