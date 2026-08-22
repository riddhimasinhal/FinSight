// TOPIC: Writing unit tests
// Unit Tests for Financial Domain Calculations

const { calculateBudgetStatus, calculateMonthlyRollup, calculateGoalProgress } = require('../../src/services/financialCalculations');

describe('Financial Domain Calculations Unit Tests', () => {

  test('calculateBudgetStatus correctly sums category spending and calculates remaining limit', () => {
    const budgets = [
      { id: 'b1', category_id: 'c1', category_name: 'Groceries', amount_limit: 500.00 },
      { id: 'b2', category_id: 'c2', category_name: 'Rent', amount_limit: 1500.00 }
    ];

    const transactions = [
      { category_id: 'c1', amount: 200.00, type: 'expense' },
      { category_id: 'c1', amount: 350.00, type: 'expense' }, // Total $550 (Over budget)
      { category_id: 'c2', amount: 1000.00, type: 'expense' }  // Total $1000 ($500 remaining)
    ];

    const status = calculateBudgetStatus(budgets, transactions);

    expect(status).toHaveLength(2);
    
    const groceryStatus = status.find(s => s.categoryId === 'c1');
    expect(groceryStatus.totalSpent).toBe(550.00);
    expect(groceryStatus.remaining).toBe(-50.00);
    expect(groceryStatus.percentage).toBe(110);
    expect(groceryStatus.isOverBudget).toBe(true);

    const rentStatus = status.find(s => s.categoryId === 'c2');
    expect(rentStatus.totalSpent).toBe(1000.00);
    expect(rentStatus.remaining).toBe(500.00);
    expect(rentStatus.percentage).toBe(67);
    expect(rentStatus.isOverBudget).toBe(false);
  });

  test('calculateMonthlyRollup correctly computes income, expenses, net savings, and savings rate', () => {
    const transactions = [
      { amount: 4000.00, type: 'income' },
      { amount: 1000.00, type: 'income' }, // Total Income = 5000
      { amount: 2000.00, type: 'expense' },
      { amount: 500.00, type: 'expense' }   // Total Expense = 2500
    ];

    const rollup = calculateMonthlyRollup(transactions);

    expect(rollup.totalIncome).toBe(5000.00);
    expect(rollup.totalExpense).toBe(2500.00);
    expect(rollup.netSavings).toBe(2500.00);
    expect(rollup.savingsRate).toBe(50); // 50% savings rate
  });

  test('calculateGoalProgress calculates percentage completion and months remaining', () => {
    const goal = {
      id: 'g1',
      title: 'Emergency Fund',
      target_amount: 10000.00,
      current_amount: 6000.00
    };

    const progress = calculateGoalProgress(goal, 500); // $500/month contribution

    expect(progress.targetAmount).toBe(10000.00);
    expect(progress.currentAmount).toBe(6000.00);
    expect(progress.remainingAmount).toBe(4000.00);
    expect(progress.percentage).toBe(60);
    expect(progress.isCompleted).toBe(false);
    expect(progress.monthsRemaining).toBe(8); // $4000 / $500 = 8 months
  });

});
