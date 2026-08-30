/**
 * Express Application — Middleware Stack
 *
 * Middleware registration order (matters for Express):
 *   1. cors()                  — cross-origin headers (must be first)
 *   2. express.json()          — parse JSON request bodies
 *   3. express.urlencoded()    — parse form-encoded bodies
 *   4. sanitizeInputMiddleware — strip/escape dangerous chars from all string fields
 *   5. Router-level: authenticateToken — per-router JWT verification
 *   6. Router-level: requireHouseholdRole — RBAC on write routes
 *   7. Route-level: aiRateLimiter / writeRateLimiter — abuse prevention
 *   8. errorHandler            — central async error sink (must be last)
 */

// TOPIC: Environment variables & secrets management
// TOPIC: Middleware
// TOPIC: RESTful endpoint design
// FinSight Personal Finance Backend Application Entry Point

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDb } = require('./db/dbClient');
const { connectMongo } = require('./db/mongoModels');
const { seedData } = require('./db/seed');
const { sanitizeInputMiddleware } = require('./middleware/sanitization');
const errorHandler = require('./middleware/errorHandler');

// Route imports
const authRoutes = require('./routes/auth.routes');
const householdRoutes = require('./routes/households.routes');
const transactionRoutes = require('./routes/transactions.routes');
const budgetRoutes = require('./routes/budgets.routes');
const goalRoutes = require('./routes/goals.routes');
const documentRoutes = require('./routes/documents.routes');
const aiRoutes = require('./routes/ai.routes');
const adminRoutes = require('./routes/admin.routes');

const app = express();
const PORT = process.env.PORT || 5000;

// TOPIC: Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// TOPIC: Input sanitization & injection awareness
app.use(sanitizeInputMiddleware);

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// TOPIC: RESTful endpoint design
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/households', householdRoutes);
app.use('/api/v1/transactions', transactionRoutes);
app.use('/api/v1/budgets', budgetRoutes);
app.use('/api/v1/goals', goalRoutes);
app.use('/api/v1/documents', documentRoutes);
app.use('/api/v1/ai', aiRoutes);
app.use('/api/v1/admin', adminRoutes);

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'FinSight Backend', timestamp: new Date() });
});

// TOPIC: Middleware (Central Error Handler)
app.use(errorHandler);

// Initialize DBs & Start Server
async function startServer() {
  try {
    await initDb();
    await connectMongo();
    
    // Seed initial data if running in dev mode
    if (process.env.NODE_ENV !== 'production') {
      await seedData();
    }

    if (process.env.NODE_ENV !== 'test') {
      app.listen(PORT, () => {
        console.log(`====================================================`);
        console.log(`FinSight Backend running on http://localhost:${PORT}`);
        console.log(`====================================================`);
      });
    }
  } catch (err) {
    console.error('Failed to start server:', err);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
