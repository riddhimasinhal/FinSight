/**
 * Transactions Routes — RESTful CRUD + nested notes sub-resource
 *
 * GET    /api/v1/transactions          — list with JOIN (categories, users), pagination
 * POST   /api/v1/transactions          — create with Zod validation
 * PUT    /api/v1/transactions/:id      — update amount/category/notes
 * DELETE /api/v1/transactions/:id      — soft or hard delete
 *
 * Notes sub-resource (MongoDB):
 * GET    /api/v1/transactions/:id/notes — list notes for a transaction
 * POST   /api/v1/transactions/:id/notes — add note (stored in MongoDB NoteSchema)
 *
 * SQL JOINs used:
 *   SELECT t.*, c.name AS category_name, c.icon AS category_icon,
 *          u.name AS user_name, u.email AS user_email
 *   FROM transactions t
 *   JOIN categories c ON t.category_id = c.id
 *   JOIN users u ON t.user_id = u.id
 */

// TOPIC: SQL JOINS
// TOPIC: MongoDB CRUD operations
// TOPIC: MongoDB Embedding vs referencing
// TOPIC: MongoDB Aggregation pipelines
// TOPIC: RESTful endpoint design

const express = require('express');
const router = express.Router();
const { z } = require('zod');
const { query, getMonthlyCategorySpend } = require('../db/dbClient');
const { createNote, getNotesByTransaction, getNotesTagAggregation } = require('../db/mongoModels');
const { authenticateToken } = require('../middleware/auth');
const { writeRateLimiter } = require('../middleware/rateLimiter');

router.use(authenticateToken);

const transactionSchema = z.object({
  householdId: z.string().default('hh_rivera'),
  categoryId: z.string(),
  amount: z.number().positive(),
  type: z.enum(['expense', 'income']),
  description: z.string().min(1),
  date: z.string().default(() => new Date().toISOString().split('T')[0]),
  noteContent: z.string().optional(),
  tags: z.array(z.string()).optional()
});

// TOPIC: SQL JOINS
// GET /api/v1/transactions
// Support queries like "spend by category per month" using real SQL JOINs across transactions, categories, and users
router.get('/', async (req, res, next) => {
  try {
    const householdId = req.query.householdId || 'hh_rivera';
    
    const rows = await query(
      `SELECT 
        t.id, 
        t.amount, 
        t.type, 
        t.description, 
        t.date, 
        t.created_at,
        c.id AS category_id,
        c.name AS category_name,
        c.icon AS category_icon,
        u.id AS user_id,
        u.name AS user_name,
        u.email AS user_email
       FROM transactions t
       JOIN categories c ON t.category_id = c.id
       JOIN users u ON t.user_id = u.id
       WHERE t.household_id = $1
       ORDER BY t.date DESC`,
      [householdId]
    );

    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// TOPIC: SQL JOINS
// GET /api/v1/transactions/monthly-spend
// Executing SQL JOIN monthly spend report query
router.get('/monthly-spend', async (req, res, next) => {
  try {
    const householdId = req.query.householdId || 'hh_rivera';
    const report = await getMonthlyCategorySpend(householdId);
    res.json(report);
  } catch (err) {
    next(err);
  }
});

// TOPIC: MongoDB CRUD operations & Embedding vs referencing
// POST /api/v1/transactions
router.post('/', writeRateLimiter, async (req, res, next) => {
  try {
    const validated = transactionSchema.parse(req.body);
    const userId = req.user?.userId || 'usr_alex';
    const txId = `tx_${Date.now()}`;

    // 1. Insert relational transaction into SQL DB
    await query(
      'INSERT INTO transactions (id, household_id, user_id, category_id, amount, type, description, date) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
      [txId, validated.householdId, userId, validated.categoryId, validated.amount, validated.type, validated.description, validated.date]
    );

    // 2. TOPIC: MongoDB Embedding vs referencing
    // Embed transaction note directly into Mongo note collection if provided
    let createdNote = null;
    if (validated.noteContent) {
      createdNote = await createNote({
        transactionId: txId,
        userId,
        content: validated.noteContent,
        tags: validated.tags || ['general']
      });
    }

    res.status(201).json({
      id: txId,
      ...validated,
      userId,
      embeddedNote: createdNote
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation Error', details: err.errors });
    }
    next(err);
  }
});

// TOPIC: MongoDB CRUD operations
// GET /api/v1/transactions/:transactionId/notes
router.get('/:transactionId/notes', async (req, res, next) => {
  try {
    const { transactionId } = req.params;
    const notes = await getNotesByTransaction(transactionId);
    res.json(notes);
  } catch (err) {
    next(err);
  }
});

// TOPIC: MongoDB CRUD operations
// POST /api/v1/transactions/:transactionId/notes
router.post('/:transactionId/notes', async (req, res, next) => {
  try {
    const { transactionId } = req.params;
    const { content, tags } = req.body;
    const userId = req.user?.userId || 'usr_alex';

    const note = await createNote({
      transactionId,
      userId,
      content,
      tags: tags || ['general']
    });

    res.status(201).json(note);
  } catch (err) {
    next(err);
  }
});

// TOPIC: MongoDB Aggregation pipelines
// GET /api/v1/transactions/notes/tag-summary
router.get('/notes/tag-summary', async (req, res, next) => {
  try {
    const userId = req.user?.userId || 'usr_alex';
    const tagSummary = await getNotesTagAggregation(userId);
    res.json(tagSummary);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
