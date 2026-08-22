// TOPIC: Automated API testing / integration tests
// Integration Tests for Auth, Transactions, Budgets, and AI Endpoints

const request = require('supertest');
const app = require('../../src/app');
const { initDb, query } = require('../../src/db/dbClient');
const { connectMongo } = require('../../src/db/mongoModels');

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  await initDb();
  await connectMongo();
});

describe('FinSight API Integration Tests', () => {

  let userToken = '';
  const testEmail = `test_${Date.now()}@finsight.app`;

  test('POST /api/v1/auth/register creates user, default household, and returns JWT', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        email: testEmail,
        password: 'Password123!',
        name: 'Integration Test User'
      });

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.email).toBe(testEmail);
    userToken = res.body.token;
  });

  test('GET /api/v1/transactions returns transaction list with relational SQL JOIN data', async () => {
    const res = await request(app)
      .get('/api/v1/transactions?householdId=hh_rivera')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    if (res.body.length > 0) {
      expect(res.body[0]).toHaveProperty('category_name');
      expect(res.body[0]).toHaveProperty('user_name');
    }
  });

  test('GET /api/v1/budgets/status calculates household budget utilization status', async () => {
    const res = await request(app)
      .get('/api/v1/budgets/status?householdId=hh_rivera')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  test('POST /api/v1/ai/agent/health-check triggers multi-step agent flow and returns structured report', async () => {
    const res = await request(app)
      .post('/api/v1/ai/agent/health-check')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        householdId: 'hh_rivera',
        prompt: 'Audit current month spending'
      });

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('runId');
    expect(res.body).toHaveProperty('steps');
    expect(res.body.steps.length).toBe(4);
    expect(res.body).toHaveProperty('structuredReport');
  }, 15000);

});
