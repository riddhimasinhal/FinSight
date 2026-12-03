/**
 * Database Seed Script
 *
 * Insertion order respects FK constraints:
 *   1. categories  (no FKs)
 *   2. users       (no FKs)
 *   3. households  (FK -> users.created_by)
 *   4. household_members (FK -> households, users)
 *   5. categories already inserted
 *   6. budgets     (FK -> households, categories)
 *   7. goals       (FK -> households)
 *   8. transactions (FK -> households, users, categories)
 *
 * Run: node src/db/seed.js
 */

// TOPIC: SQL Relational schema design
// TOPIC: Password hashing

const bcrypt = require('bcryptjs');
const { initDb, query } = require('./dbClient');
const { connectMongo, createNote } = require('./mongoModels');

async function seedData() {
  console.log('Seeding FinSight database...');
  await initDb();
  await connectMongo();

  // 1. Clear existing data
  await query('DELETE FROM transactions');
  await query('DELETE FROM budgets');
  await query('DELETE FROM goals');
  await query('DELETE FROM household_members');
  await query('DELETE FROM households');
  await query('DELETE FROM categories');
  await query('DELETE FROM users');

  // 2. Insert Categories
  const categories = [
    { id: 'cat_groceries', name: 'Groceries & Dining', type: 'expense', icon: 'shopping-cart' },
    { id: 'cat_housing', name: 'Housing & Rent', type: 'expense', icon: 'home' },
    { id: 'cat_utilities', name: 'Utilities & Bills', type: 'expense', icon: 'zap' },
    { id: 'cat_transport', name: 'Transportation', type: 'expense', icon: 'car' },
    { id: 'cat_entertainment', name: 'Entertainment', type: 'expense', icon: 'film' },
    { id: 'cat_healthcare', name: 'Healthcare', type: 'expense', icon: 'heart' },
    { id: 'cat_salary', name: 'Salary & Income', type: 'income', icon: 'briefcase' },
    { id: 'cat_investments', name: 'Investments', type: 'income', icon: 'trending-up' }
  ];

  for (const c of categories) {
    await query('INSERT INTO categories (id, name, type, icon) VALUES ($1, $2, $3, $4)', [
      c.id, c.name, c.type, c.icon
    ]);
  }

  // TOPIC: Password hashing
  const passwordHash = await bcrypt.hash('Password123!', 10);

  // 3. Insert Users
  const alexId = 'usr_alex';
  const morganId = 'usr_morgan';

  await query(
    'INSERT INTO users (id, email, password_hash, name, auth_provider) VALUES ($1, $2, $3, $4, $5)',
    [alexId, 'alex@finsight.app', passwordHash, 'Alex Rivera (Owner)', 'local']
  );

  await query(
    'INSERT INTO users (id, email, password_hash, name, auth_provider) VALUES ($1, $2, $3, $4, $5)',
    [morganId, 'morgan@finsight.app', passwordHash, 'Morgan Smith (Member)', 'local']
  );

  // 4. Insert Household
  const householdId = 'hh_rivera';
  await query(
    'INSERT INTO households (id, name, created_by) VALUES ($1, $2, $3)',
    [householdId, 'Rivera Household', alexId]
  );

  // TOPIC: Role-based authorization checks
  // Alex is Household Owner, Morgan is Household Member
  await query(
    'INSERT INTO household_members (id, household_id, user_id, role) VALUES ($1, $2, $3, $4)',
    ['hm_alex', householdId, alexId, 'owner']
  );
  await query(
    'INSERT INTO household_members (id, household_id, user_id, role) VALUES ($1, $2, $3, $4)',
    ['hm_morgan', householdId, morganId, 'member']
  );

  // 5. Insert Budgets
  await query(
    'INSERT INTO budgets (id, household_id, category_id, amount_limit, period, start_date) VALUES ($1, $2, $3, $4, $5, $6)',
    ['bgt_groc', householdId, 'cat_groceries', 800.00, 'monthly', '2026-08-01']
  );
  await query(
    'INSERT INTO budgets (id, household_id, category_id, amount_limit, period, start_date) VALUES ($1, $2, $3, $4, $5, $6)',
    ['bgt_rent', householdId, 'cat_housing', 2200.00, 'monthly', '2026-08-01']
  );
  await query(
    'INSERT INTO budgets (id, household_id, category_id, amount_limit, period, start_date) VALUES ($1, $2, $3, $4, $5, $6)',
    ['bgt_util', householdId, 'cat_utilities', 350.00, 'monthly', '2026-08-01']
  );
  await query(
    'INSERT INTO budgets (id, household_id, category_id, amount_limit, period, start_date) VALUES ($1, $2, $3, $4, $5, $6)',
    ['bgt_ent', householdId, 'cat_entertainment', 250.00, 'monthly', '2026-08-01']
  );

  // 6. Insert Goals
  await query(
    'INSERT INTO goals (id, household_id, title, target_amount, current_amount, deadline) VALUES ($1, $2, $3, $4, $5, $6)',
    ['goal_emergency', householdId, 'Emergency Savings Fund', 10000.00, 6500.00, '2026-12-31']
  );
  await query(
    'INSERT INTO goals (id, household_id, title, target_amount, current_amount, deadline) VALUES ($1, $2, $3, $4, $5, $6)',
    ['goal_vacation', householdId, 'Japan Summer Trip 2027', 5000.00, 2100.00, '2027-06-01']
  );

  // 7. Insert Transactions
  const seedTx = [
    { id: 'tx_1', userId: alexId, categoryId: 'cat_salary', amount: 5500.00, type: 'income', desc: 'Monthly Tech Salary Deposit', date: '2026-08-01' },
    { id: 'tx_2', userId: alexId, categoryId: 'cat_housing', amount: 2150.00, type: 'expense', desc: 'August Apartment Rent', date: '2026-08-02' },
    { id: 'tx_3', userId: morganId, categoryId: 'cat_groceries', amount: 245.80, type: 'expense', desc: 'Trader Joe\'s Organic Groceries', date: '2026-08-05' },
    { id: 'tx_4', userId: alexId, categoryId: 'cat_utilities', amount: 185.30, type: 'expense', desc: 'Electric & Broadband Bill', date: '2026-08-07' },
    { id: 'tx_5', userId: morganId, categoryId: 'cat_groceries', amount: 189.40, type: 'expense', desc: 'Whole Foods Market', date: '2026-08-12' },
    { id: 'tx_6', userId: alexId, categoryId: 'cat_transport', amount: 75.00, type: 'expense', desc: 'Metropolitan Transit Rail Pass', date: '2026-08-14' },
    { id: 'tx_7', userId: alexId, categoryId: 'cat_entertainment', amount: 120.00, type: 'expense', desc: 'Concert Tickets & Dinner', date: '2026-08-18' },
    { id: 'tx_8', userId: morganId, categoryId: 'cat_groceries', amount: 295.10, type: 'expense', desc: 'Costco Wholesale Bulk Supplies', date: '2026-08-20' }
  ];

  for (const t of seedTx) {
    await query(
      'INSERT INTO transactions (id, household_id, user_id, category_id, amount, type, description, date) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
      [t.id, householdId, t.userId, t.categoryId, t.amount, t.type, t.desc, t.date]
    );

    // TOPIC: MongoDB Embedding vs referencing
    // Embed initial notes into Mongo note store for transactions
    if (t.categoryId === 'cat_groceries') {
      await createNote({
        transactionId: t.id,
        userId: t.userId,
        content: `Bulk organic groceries purchased for household. Attached receipt image saved.`,
        tags: ['food', 'groceries', 'household']
      });
    }
  }

  console.log('FinSight Database seeded successfully!');
}

if (require.main === module) {
  seedData()
    .then(() => process.exit(0))
    .catch(err => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}

module.exports = { seedData };
