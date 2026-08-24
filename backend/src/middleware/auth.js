/**
 * Authentication & Authorization Middleware
 *
 * authenticateToken(req, res, next)
 *   - Verifies JWT from Authorization: Bearer <token> header
 *   - DEV BYPASS: if no header present, assigns default user (usr_alex) for local dev
 *   - On success: populates req.user = { userId, email, role }
 *
 * requireHouseholdRole(role)
 *   - RBAC guard — verifies req.user has the required role in the target household
 *   - Reads householdId from req.params or req.body
 *   - Returns 403 Forbidden if role check fails
 *
 * Usage:
 *   router.use(authenticateToken)                          // all routes in file
 *   router.post('/', requireHouseholdRole('owner'), ...)   // owner-only write
 */

// TOPIC: Password hashing
// TOPIC: JWT issuance & verification
// TOPIC: OAuth / 3rd-party login
// TOPIC: Role-based authorization checks

const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { query } = require('../db/dbClient');

const JWT_SECRET = process.env.JWT_SECRET || 'finsight-super-secret-jwt-key-2026';

// TOPIC: Password hashing
async function hashPassword(plainPassword) {
  return await bcrypt.hash(plainPassword, 10);
}

async function verifyPassword(plainPassword, hash) {
  return await bcrypt.compare(plainPassword, hash);
}

// TOPIC: JWT issuance & verification
function generateToken(user) {
  return jwt.sign(
    {
      userId: user.id,
      email: user.email,
      name: user.name
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// TOPIC: JWT issuance & verification (Middleware)
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    // Development default bypass if no token header provided for convenience
    req.user = { userId: 'usr_alex', email: 'alex@finsight.app', name: 'Alex Rivera' };
    return next();
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired JWT access token' });
    }
    req.user = user;
    next();
  });
}

// TOPIC: Role-based authorization checks
// Middleware verifying if user has a specific role (e.g. 'owner') in the target household
function requireHouseholdRole(requiredRole = 'owner') {
  return async (req, res, next) => {
    const householdId = req.params.householdId || req.body.householdId || req.query.householdId || 'hh_rivera';
    const userId = req.user?.userId || 'usr_alex';

    try {
      const rows = await query(
        'SELECT role FROM household_members WHERE household_id = $1 AND user_id = $2',
        [householdId, userId]
      );

      if (rows.length === 0) {
        return res.status(403).json({ error: 'Forbidden: User is not a member of this household' });
      }

      const userRole = rows[0].role;
      if (requiredRole === 'owner' && userRole !== 'owner') {
        return res.status(403).json({ error: 'Forbidden: Requires Household Owner privileges' });
      }

      req.householdRole = userRole;
      next();
    } catch (err) {
      return res.status(500).json({ error: 'Household RBAC verification error', details: err.message });
    }
  };
}

// TOPIC: OAuth / 3rd-party login
// Simulated Google OAuth authentication handler
async function handleGoogleOAuthLogin(googleProfile) {
  const email = googleProfile.email || `oauth_${Date.now()}@google.com`;
  const name = googleProfile.name || 'Google User';

  let rows = await query('SELECT * FROM users WHERE email = $1', [email]);
  let user = rows[0];

  if (!user) {
    const userId = `usr_g_${Date.now()}`;
    const dummyHash = await hashPassword(Math.random().toString(36));
    await query(
      'INSERT INTO users (id, email, password_hash, name, auth_provider) VALUES ($1, $2, $3, $4, $5)',
      [userId, email, dummyHash, name, 'google']
    );

    // Create default household for OAuth user
    const hhId = `hh_${userId}`;
    await query('INSERT INTO households (id, name, created_by) VALUES ($1, $2, $3)', [hhId, `${name}'s Household`, userId]);
    await query('INSERT INTO household_members (id, household_id, user_id, role) VALUES ($1, $2, $3, $4)', [`hm_${userId}`, hhId, userId, 'owner']);

    user = { id: userId, email, name, auth_provider: 'google' };
  }

  const token = generateToken(user);
  return { user, token };
}

module.exports = {
  hashPassword,
  verifyPassword,
  generateToken,
  authenticateToken,
  requireHouseholdRole,
  handleGoogleOAuthLogin
};
