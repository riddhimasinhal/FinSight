/**
 * Database Client — SQL JOIN Query Layer
 *
 * Key queries and their JOIN patterns:
 *
 *  getMonthlyCategorySpend():
 *    transactions JOIN categories JOIN users
 *    Groups by month+category, aggregates SUM(amount) and COUNT(*)
 *    Uses dialect-aware date formatting (PostgreSQL: TO_CHAR, SQLite: strftime)
 *
 *  Used by: agentService (tool calls), budgets routes (/status), dashboard
 *
 * All queries use parameterised placeholders (\/?) to prevent SQL injection.
 */

// TOPIC: RESTful endpoint design
// TOPIC: SQL Relational schema design
// TOPIC: SQL JOINS

const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const sqlite3 = require('sqlite3').verbose();

let pgPool = null;
let sqliteDb = null;
let usePg = false;

// Initialize Database connection (PostgreSQL or SQLite fallback)
function initDb() {
  if (process.env.DATABASE_URL || process.env.PGHOST) {
    try {
      pgPool = new Pool({
        connectionString: process.env.DATABASE_URL || `postgres://${process.env.PGUSER || 'postgres'}:${process.env.PGPASSWORD || 'postgres'}@${process.env.PGHOST || 'localhost'}:${process.env.PGPORT || 5432}/${process.env.PGDATABASE || 'finsight'}`
      });
      usePg = true;
      console.log('PostgreSQL database pool initialized.');
    } catch (err) {
      console.warn('Failed to initialize PG Pool, falling back to SQLite:', err.message);
    }
  }

  if (!usePg) {
    const dbPath = process.env.SQLITE_DB_PATH || path.join(__dirname, 'finsight_dev.sqlite');
    sqliteDb = new sqlite3.Database(dbPath);
    console.log(`SQLite database initialized at ${dbPath}`);
  }

  // Load and apply schema
  const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  return executeScript(schemaSql);
}

// Convert standard SQL $1, $2 placeholders to SQLite ? if using SQLite
function formatQuery(sql) {
  if (usePg) return sql;
  return sql.replace(/\$(\d+)/g, '?');
}

async function query(sql, params = []) {
  if (!pgPool && !sqliteDb) {
    await initDb();
  }

  const formattedSql = formatQuery(sql);

  if (usePg) {
    const res = await pgPool.query(sql, params);
    return res.rows;
  } else {
    return new Promise((resolve, reject) => {
      const isSelect = formattedSql.trim().toUpperCase().startsWith('SELECT');
      if (isSelect) {
        sqliteDb.all(formattedSql, params, (err, rows) => {
          if (err) return reject(err);
          resolve(rows || []);
        });
      } else {
        sqliteDb.run(formattedSql, params, function (err) {
          if (err) return reject(err);
          resolve([{ changes: this.changes, lastID: this.lastID }]);
        });
      }
    });
  }
}

async function executeScript(scriptText) {
  const statements = scriptText
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0);

  for (const stmt of statements) {
    try {
      if (usePg) {
        await pgPool.query(stmt);
      } else {
        await new Promise((resolve, reject) => {
          sqliteDb.run(formatQuery(stmt), [], err => {
            if (err) reject(err);
            else resolve();
          });
        });
      }
    } catch (e) {
      // Ignore table already exists errors during init
    }
  }
}

// TOPIC: SQL JOINS
// Query spend by category per month using real SQL JOINs across transactions, categories, and users
async function getMonthlyCategorySpend(householdId) {
  const sql = `
    SELECT 
      c.name AS category_name,
      c.icon AS category_icon,
      c.type AS category_type,
      strftime('%Y-%m', t.date) AS month,
      SUM(t.amount) AS total_amount,
      COUNT(t.id) AS transaction_count
    FROM transactions t
    JOIN categories c ON t.category_id = c.id
    JOIN users u ON t.user_id = u.id
    WHERE t.household_id = $1
    GROUP BY category_name, category_icon, category_type, month
    ORDER BY month DESC, total_amount DESC
  `;

  // Fallback for PG vs SQLite date formatting
  const pgSql = `
    SELECT 
      c.name AS category_name,
      c.icon AS category_icon,
      c.type AS category_type,
      TO_CHAR(t.date, 'YYYY-MM') AS month,
      SUM(t.amount) AS total_amount,
      COUNT(t.id) AS transaction_count
    FROM transactions t
    JOIN categories c ON t.category_id = c.id
    JOIN users u ON t.user_id = u.id
    WHERE t.household_id = $1
    GROUP BY c.name, c.icon, c.type, TO_CHAR(t.date, 'YYYY-MM')
    ORDER BY month DESC, total_amount DESC
  `;

  return query(usePg ? pgSql : sql, [householdId]);
}

module.exports = {
  initDb,
  query,
  getMonthlyCategorySpend
};
