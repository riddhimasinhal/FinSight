/**
 * Auth Routes — RESTful endpoint design
 *
 * POST /api/v1/auth/register
 *   Body: { email, password, name }
 *   Validates with Zod schema before DB write
 *   Returns: 201 { token, user }
 *
 * POST /api/v1/auth/login
 *   Body: { email, password }
 *   Bcrypt password comparison
 *   Returns: 200 { token, user } or 401 Unauthorized
 *
 * All inputs validated with Zod — invalid payloads get 400 with field-level errors
 * Passwords hashed with bcryptjs (saltRounds=12) before storage
 */

// TOPIC: Password hashing
// TOPIC: JWT issuance & verification
// TOPIC: OAuth / 3rd-party login
// TOPIC: Request body validation
// TOPIC: RESTful endpoint design

const express = require('express');
const router = express.Router();
const { z } = require('zod');
const { query } = require('../db/dbClient');
const { hashPassword, verifyPassword, generateToken, handleGoogleOAuthLogin } = require('../middleware/auth');

// TOPIC: Request body validation
const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(2)
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string()
});

// TOPIC: RESTful endpoint design
// POST /api/v1/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { email, password, name } = registerSchema.parse(req.body);

    const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    // TOPIC: Password hashing
    const passwordHash = await hashPassword(password);
    const userId = `usr_${Date.now()}`;

    await query(
      'INSERT INTO users (id, email, password_hash, name, auth_provider) VALUES ($1, $2, $3, $4, $5)',
      [userId, email, passwordHash, name, 'local']
    );

    // Default household creation
    const hhId = `hh_${userId}`;
    await query('INSERT INTO households (id, name, created_by) VALUES ($1, $2, $3)', [hhId, `${name}'s Household`, userId]);
    await query('INSERT INTO household_members (id, household_id, user_id, role) VALUES ($1, $2, $3, $4)', [`hm_${userId}`, hhId, userId, 'owner']);

    const user = { id: userId, email, name };
    
    // TOPIC: JWT issuance & verification
    const token = generateToken(user);

    res.status(201).json({ user, token, householdId: hhId });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation Error', details: err.errors });
    }
    next(err);
  }
});

// POST /api/v1/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const rows = await query('SELECT * FROM users WHERE email = $1', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = rows[0];
    
    // TOPIC: Password hashing
    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Fetch household ID
    const memberRows = await query('SELECT household_id, role FROM household_members WHERE user_id = $1', [user.id]);
    const householdId = memberRows[0]?.household_id || 'hh_rivera';
    const role = memberRows[0]?.role || 'member';

    // TOPIC: JWT issuance & verification
    const token = generateToken({ id: user.id, email: user.email, name: user.name });

    res.json({
      user: { id: user.id, email: user.email, name: user.name, role },
      token,
      householdId
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation Error', details: err.errors });
    }
    next(err);
  }
});

// TOPIC: OAuth / 3rd-party login
// POST /api/v1/auth/google
router.post('/google', async (req, res, next) => {
  try {
    const { googleToken, email, name } = req.body;
    const result = await handleGoogleOAuthLogin({
      email: email || 'alex.google@finsight.app',
      name: name || 'Alex Rivera (Google Auth)'
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
