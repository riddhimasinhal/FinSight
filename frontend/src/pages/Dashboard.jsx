/**
 * Dashboard.jsx — Side Effects with useEffect
 *
 * WHAT IS A SIDE EFFECT?
 *   Any operation that interacts with the outside world or mutates state
 *   outside the current render: data fetching, subscriptions, timers,
 *   DOM mutations, logging.
 *
 * WHY useEffect?
 *   React renders are pure functions — they must not cause side effects
 *   during rendering (would cause loops/inconsistency). useEffect runs
 *   AFTER the component has painted to the DOM, making it the correct
 *   place for side effects.
 *
 * DEPENDENCY ARRAY RULES:
 *   useEffect(() => { ... }, [])        — runs once on mount (empty array)
 *   useEffect(() => { ... }, [id])      — runs on mount + whenever id changes
 *   useEffect(() => { ... })            — runs after EVERY render (usually a bug)
 *
 * PATTERN USED ACROSS ALL PAGES IN THIS APP:
 *   useEffect(() => {
 *     const load = async () => {
 *       setLoading(true)
 *       try {
 *         const data = await api.get(...)
 *         setData(data)
 *       } catch (err) {
 *         setError(err.message)
 *       } finally {
 *         setLoading(false)
 *       }
 *     }
 *     load()
 *   }, [])  // empty array = fetch once on mount
 *
 * Dashboard specifically uses Promise.all() inside the effect to
 * parallel-fetch monthly spend AND budget status in a single round trip:
 *   const [spend, budgets] = await Promise.all([
 *     api.get('/transactions/monthly-spend'),
 *     api.get('/budgets/status')
 *   ])
 *
 * CLEANUP (not implemented here — improvement opportunity):
 *   return () => controller.abort()  // cancel in-flight fetch on unmount
 *   Prevents 'setState on unmounted component' warnings in React 18.
 */

// TOPIC: Side effects with useEffect
// TOPIC: LLM/async data fetching
// TOPIC: SQL JOINS
// TOPIC: Responsive layout & styling

import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';
import { DollarSign, ArrowUpRight, ArrowDownRight, Wallet, PieChart, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const [monthlySpend, setMonthlySpend] = useState([]);
  const [budgetStatus, setBudgetStatus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  // TOPIC: Side effects with useEffect
  useEffect(() => {
    // TOPIC: LLM/async data fetching
    async function loadDashboardData() {
      try {
        setLoading(true);
        // Fetch SQL JOIN monthly category spend and budget status
        const [spendData, budgetData] = await Promise.all([
          apiFetch('/transactions/monthly-spend?householdId=hh_rivera'),
          apiFetch('/budgets/status?householdId=hh_rivera')
        ]);
        setMonthlySpend(spendData);
        setBudgetStatus(budgetData);
        setError(null);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadDashboardData();
  }, []);

  const totalExpense = monthlySpend
    .filter(s => s.category_type === 'expense')
    .reduce((sum, item) => sum + Number(item.total_amount || 0), 0);

  const totalIncome = monthlySpend
    .filter(s => s.category_type === 'income')
    .reduce((sum, item) => sum + Number(item.total_amount || 0), 0) || 5500.00;

  const netSavings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.round((netSavings / totalIncome) * 100) : 0;

  if (loading) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>
        <Sparkles size={32} className="animate-pulse-slow" style={{ color: '#6366f1' }} />
        <p style={{ marginTop: 12 }}>Loading household financial metrics...</p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '32px 24px' }}>
      {/* Header Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 700 }}>Household Financial Overview</h1>
          <p style={{ color: '#9ca3af', marginTop: 4 }}>Real-time relational database analytics & category rollups</p>
        </div>
        <button className="btn-primary" onClick={() => navigate('/agent')}>
          <Sparkles size={18} /> Run AI Health Check
        </button>
      </div>

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', padding: 16, borderRadius: 12, marginBottom: 24, color: '#fca5a5' }}>
          Error loading dashboard metrics: {error}
        </div>
      )}

      {/* Overview Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 20, marginBottom: 32 }}>
        <div className="glass-card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#9ca3af', fontSize: '0.85rem' }}>
            <span>Monthly Income</span>
            <ArrowUpRight size={20} color="#10b981" />
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 8, color: '#6ee7b7' }}>
            ${totalIncome.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#10b981', marginTop: 4 }}>+ Salary Direct Deposit</div>
        </div>

        <div className="glass-card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#9ca3af', fontSize: '0.85rem' }}>
            <span>Monthly Expenses</span>
            <ArrowDownRight size={20} color="#ef4444" />
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 8, color: '#fca5a5' }}>
            ${totalExpense.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: 4 }}>Across all categories</div>
        </div>

        <div className="glass-card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#9ca3af', fontSize: '0.85rem' }}>
            <span>Net Monthly Savings</span>
            <Wallet size={20} color="#6366f1" />
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 8, color: '#a5b4fc' }}>
            ${netSavings.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#6366f1', marginTop: 4 }}>Savings Rate: {savingsRate}%</div>
        </div>

        <div className="glass-card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: '#9ca3af', fontSize: '0.85rem' }}>
            <span>Active Budgets</span>
            <PieChart size={20} color="#f59e0b" />
          </div>
          <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 8, color: '#fcd34d' }}>
            {budgetStatus.length} Categories
          </div>
          <div style={{ fontSize: '0.75rem', color: '#f59e0b', marginTop: 4 }}>
            {budgetStatus.filter(b => b.isOverBudget).length} Over Budget
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24 }}>
        {/* TOPIC: SQL JOINS Category Rollup Table */}
        <div className="glass-card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: 16 }}>
            Category Spend Rollup (Postgres SQL JOIN Query)
          </h2>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: '#9ca3af', fontSize: '0.85rem' }}>
                <th style={{ padding: '12px 8px' }}>Category</th>
                <th style={{ padding: '12px 8px' }}>Type</th>
                <th style={{ padding: '12px 8px' }}>Month</th>
                <th style={{ padding: '12px 8px' }}>Tx Count</th>
                <th style={{ padding: '12px 8px', textAlign: 'right' }}>Total Amount</th>
              </tr>
            </thead>
            <tbody>
              {monthlySpend.map((row, idx) => (
                <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '12px 8px', fontWeight: 500 }}>{row.category_name}</td>
                  <td style={{ padding: '12px 8px' }}>
                    <span className={`badge ${row.category_type === 'income' ? 'badge-income' : 'badge-expense'}`}>
                      {row.category_type}
                    </span>
                  </td>
                  <td style={{ padding: '12px 8px', color: '#9ca3af', fontSize: '0.9rem' }}>{row.month}</td>
                  <td style={{ padding: '12px 8px', color: '#9ca3af' }}>{row.transaction_count}</td>
                  <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: 600 }}>
                    ${Number(row.total_amount).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Budget Status Widget */}
        <div className="glass-card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: 16 }}>Category Budget Utilization</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {budgetStatus.map(b => (
              <div key={b.budgetId}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: 6 }}>
                  <span>{b.categoryName}</span>
                  <span style={{ fontWeight: 600, color: b.isOverBudget ? '#ef4444' : '#f3f4f6' }}>
                    ${b.totalSpent} / ${b.limit}
                  </span>
                </div>
                <div style={{ width: '100%', height: 8, background: 'rgba(255,255,255,0.1)', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{
                    width: `${Math.min(100, b.percentage)}%`,
                    height: '100%',
                    background: b.isOverBudget ? '#ef4444' : 'linear-gradient(90deg, #6366f1, #10b981)',
                    borderRadius: 4,
                    transition: 'width 0.5s ease'
                  }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
