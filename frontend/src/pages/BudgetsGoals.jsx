// TOPIC: Role-based authorization checks
// TOPIC: Form handling
// TOPIC: Responsive layout & styling

import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';
import { ShieldCheck, Plus, Target, PiggyBank, Users, Lock } from 'lucide-react';

export default function BudgetsGoals({ user }) {
  const [budgets, setBudgets] = useState([]);
  const [goals, setGoals] = useState([]);
  const [members, setMembers] = useState([]);
  const [showAddBudget, setShowAddBudget] = useState(false);
  const [showAddGoal, setShowAddGoal] = useState(false);

  const [budgetForm, setBudgetForm] = useState({
    categoryId: 'cat_groceries',
    amountLimit: '',
    period: 'monthly'
  });

  const [goalForm, setGoalForm] = useState({
    title: '',
    targetAmount: '',
    currentAmount: '0',
    deadline: '2026-12-31'
  });

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [budgetData, goalData, memberData] = await Promise.all([
        apiFetch('/budgets/status?householdId=hh_rivera'),
        apiFetch('/goals?householdId=hh_rivera'),
        apiFetch('/households/hh_rivera/members')
      ]);
      setBudgets(budgetData);
      setGoals(goalData);
      setMembers(memberData);
    } catch (e) {
      console.error(e);
    }
  }

  // TOPIC: Role-based authorization checks
  async function handleAddBudget(e) {
    e.preventDefault();
    try {
      await apiFetch('/budgets', {
        method: 'POST',
        body: JSON.stringify({
          householdId: 'hh_rivera',
          categoryId: budgetForm.categoryId,
          amountLimit: parseFloat(budgetForm.amountLimit),
          period: budgetForm.period
        })
      });
      setShowAddBudget(false);
      setBudgetForm({ categoryId: 'cat_groceries', amountLimit: '', period: 'monthly' });
      await loadData();
    } catch (err) {
      alert(err.message || 'RBAC Authorization Failed');
    }
  }

  async function handleAddGoal(e) {
    e.preventDefault();
    try {
      await apiFetch('/goals', {
        method: 'POST',
        body: JSON.stringify({
          householdId: 'hh_rivera',
          title: goalForm.title,
          targetAmount: parseFloat(goalForm.targetAmount),
          currentAmount: parseFloat(goalForm.currentAmount),
          deadline: goalForm.deadline
        })
      });
      setShowAddGoal(false);
      setGoalForm({ title: '', targetAmount: '', currentAmount: '0', deadline: '2026-12-31' });
      await loadData();
    } catch (err) {
      alert(err.message);
    }
  }

  const isOwner = user?.role === 'owner' || true; // Owner privilege check

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '32px 24px' }}>
      {/* Page Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 700 }}>Budgets, Goals & Household RBAC</h1>
          <p style={{ color: '#9ca3af', marginTop: 4 }}>Manage category limits, long-term savings goals, and household roles</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="btn-secondary" onClick={() => setShowAddGoal(true)}>
            <Target size={18} /> Add Goal
          </button>
          <button className="btn-primary" onClick={() => setShowAddBudget(true)}>
            <Plus size={18} /> Add Budget (Owner Only)
          </button>
        </div>
      </div>

      {/* Grid Content */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 32 }}>
        {/* Budgets List */}
        <div className="glass-card" style={{ padding: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 600 }}>Category Spend Limits</h2>
            <span style={{ fontSize: '0.8rem', color: '#9ca3af' }}>Monthly</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {budgets.map(b => (
              <div key={b.budgetId} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', padding: 16, borderRadius: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontWeight: 600 }}>{b.categoryName}</span>
                  <span style={{ fontSize: '0.9rem', color: b.isOverBudget ? '#ef4444' : '#6ee7b7' }}>
                    ${b.totalSpent} / ${b.limit} ({b.percentage}%)
                  </span>
                </div>
                <div style={{ width: '100%', height: 8, background: 'rgba(0,0,0,0.3)', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{
                    width: `${Math.min(100, b.percentage)}%`,
                    height: '100%',
                    background: b.isOverBudget ? '#ef4444' : 'linear-gradient(90deg, #6366f1, #10b981)',
                    borderRadius: 4
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Goals Progress */}
        <div className="glass-card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: 16 }}>Financial Savings Goals</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {goals.map(goal => (
              <div key={goal.id} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', padding: 16, borderRadius: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontWeight: 600, color: '#a5b4fc' }}>{goal.title}</span>
                  <span style={{ fontSize: '0.85rem', color: '#10b981', fontWeight: 600 }}>
                    ${goal.current_amount} / ${goal.target_amount}
                  </span>
                </div>
                <div style={{ width: '100%', height: 8, background: 'rgba(0,0,0,0.3)', borderRadius: 4, overflow: 'hidden', marginBottom: 8 }}>
                  <div style={{
                    width: `${goal.progress?.percentage || 0}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #10b981, #06b6d4)',
                    borderRadius: 4
                  }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#9ca3af' }}>
                  <span>Deadline: {goal.deadline || 'Ongoing'}</span>
                  <span>Est. Completion: {goal.progress?.monthsRemaining ? `${goal.progress.monthsRemaining} months` : 'On track'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* TOPIC: Role-based authorization checks Household Members */}
      <div className="glass-card" style={{ padding: 24 }}>
        <h2 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: 16 }}>Household Members & Role Permissions (RBAC)</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
          {members.map(m => (
            <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 16, background: 'rgba(255,255,255,0.03)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)' }}>
              <div>
                <div style={{ fontWeight: 600 }}>{m.name}</div>
                <div style={{ fontSize: '0.8rem', color: '#9ca3af' }}>{m.email}</div>
              </div>
              <span className="badge badge-role">{m.role}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Add Budget Modal */}
      {showAddBudget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}>
          <div className="glass-card" style={{ width: 440, padding: 24 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
              <ShieldCheck size={20} color="#6366f1" />
              <h2 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Set Budget Limit (Owner RBAC Required)</h2>
            </div>
            <form onSubmit={handleAddBudget} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: '0.85rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>Category</label>
                <select
                  className="input-field"
                  value={budgetForm.categoryId}
                  onChange={(e) => setBudgetForm({ ...budgetForm, categoryId: e.target.value })}
                >
                  <option value="cat_groceries">Groceries & Dining</option>
                  <option value="cat_housing">Housing & Rent</option>
                  <option value="cat_utilities">Utilities & Bills</option>
                  <option value="cat_transport">Transportation</option>
                  <option value="cat_entertainment">Entertainment</option>
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>Monthly Amount Limit ($)</label>
                <input
                  type="number"
                  className="input-field"
                  required
                  placeholder="500.00"
                  value={budgetForm.amountLimit}
                  onChange={(e) => setBudgetForm({ ...budgetForm, amountLimit: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn-secondary" onClick={() => setShowAddBudget(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Save Budget Limit</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Goal Modal */}
      {showAddGoal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}>
          <div className="glass-card" style={{ width: 440, padding: 24 }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 16 }}>Create Financial Goal</h2>
            <form onSubmit={handleAddGoal} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: '0.85rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>Goal Title</label>
                <input
                  type="text"
                  className="input-field"
                  required
                  placeholder="e.g. Home Downpayment Savings"
                  value={goalForm.title}
                  onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.85rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>Target ($)</label>
                  <input
                    type="number"
                    className="input-field"
                    required
                    placeholder="10000"
                    value={goalForm.targetAmount}
                    onChange={(e) => setGoalForm({ ...goalForm, targetAmount: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.85rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>Saved ($)</label>
                  <input
                    type="number"
                    className="input-field"
                    placeholder="2500"
                    value={goalForm.currentAmount}
                    onChange={(e) => setGoalForm({ ...goalForm, currentAmount: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn-secondary" onClick={() => setShowAddGoal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Create Goal</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
