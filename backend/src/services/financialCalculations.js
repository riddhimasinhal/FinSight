// TOPIC: Writing unit tests
// Core Financial Calculations Utility

/**
 * Calculates budget status and percentage utilized per category.
 * @param {Array} budgets - List of budget objects
 * @param {Array} transactions - List of transaction objects
 * @returns {Array} List of budget status items
 */
function calculateBudgetStatus(budgets = [], transactions = []) {
  return budgets.map(budget => {
    const categoryTx = transactions.filter(
      t => t.category_id === budget.category_id && t.type === 'expense'
    );
    const totalSpent = categoryTx.reduce((sum, t) => sum + Number(t.amount || 0), 0);
    const limit = Number(budget.amount_limit || 0);
    const remaining = limit - totalSpent;
    const percentage = limit > 0 ? Math.round((totalSpent / limit) * 100) : 0;
    const isOverBudget = totalSpent > limit;

    return {
      budgetId: budget.id,
      categoryId: budget.category_id,
      categoryName: budget.category_name || 'Category',
      limit,
      totalSpent: Number(totalSpent.toFixed(2)),
      remaining: Number(remaining.toFixed(2)),
      percentage,
      isOverBudget
    };
  });
}

/**
 * Rollup transactions by monthly income vs expense totals.
 * @param {Array} transactions 
 * @returns {Object} { totalIncome, totalExpense, netSavings, savingsRate }
 */
function calculateMonthlyRollup(transactions = []) {
  let totalIncome = 0;
  let totalExpense = 0;

  for (const tx of transactions) {
    const amt = Number(tx.amount || 0);
    if (tx.type === 'income') {
      totalIncome += amt;
    } else if (tx.type === 'expense') {
      totalExpense += amt;
    }
  }

  const netSavings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.round((netSavings / totalIncome) * 100) : 0;

  return {
    totalIncome: Number(totalIncome.toFixed(2)),
    totalExpense: Number(totalExpense.toFixed(2)),
    netSavings: Number(netSavings.toFixed(2)),
    savingsRate
  };
}

/**
 * Calculates goal progress percentage and estimated time to completion.
 * @param {Object} goal - Goal object { target_amount, current_amount, deadline }
 * @param {Number} monthlyContribution - Estimated monthly contribution
 * @returns {Object} Goal progress status
 */
function calculateGoalProgress(goal, monthlyContribution = 0) {
  const target = Number(goal.target_amount || 0);
  const current = Number(goal.current_amount || 0);
  const remaining = Math.max(0, target - current);
  const percentage = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;
  const monthsRemaining = monthlyContribution > 0 ? Math.ceil(remaining / monthlyContribution) : null;

  return {
    goalId: goal.id,
    title: goal.title,
    targetAmount: target,
    currentAmount: current,
    remainingAmount: Number(remaining.toFixed(2)),
    percentage,
    isCompleted: current >= target,
    monthsRemaining
  };
}

module.exports = {
  calculateBudgetStatus,
  calculateMonthlyRollup,
  calculateGoalProgress
};
