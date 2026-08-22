// TOPIC: SQL JOINS
// TOPIC: MongoDB CRUD operations
// TOPIC: MongoDB Embedding vs referencing
// TOPIC: Form handling
// TOPIC: JS Fundamentals - Closures
// TOPIC: Responsive layout & styling

import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';
import { useDebounceClosure } from '../hooks/useDebounceClosure';
import { Plus, StickyNote, Tag, Calendar, User, Search, CheckCircle2 } from 'lucide-react';

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [filteredTx, setFilteredTx] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeNotesTx, setActiveNotesTx] = useState(null);
  const [notesList, setNotesList] = useState([]);
  const [newNoteText, setNewNoteText] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Form handling state
  const [formData, setFormData] = useState({
    categoryId: 'cat_groceries',
    amount: '',
    type: 'expense',
    description: '',
    date: new Date().toISOString().split('T')[0],
    noteContent: '',
    tags: 'groceries, food'
  });

  useEffect(() => {
    loadTransactions();
    loadCategories();
  }, []);

  async function loadTransactions() {
    try {
      const data = await apiFetch('/transactions?householdId=hh_rivera');
      setTransactions(data);
      setFilteredTx(data);
    } catch (e) {
      console.error(e);
    }
  }

  async function loadCategories() {
    // Categories list for select box
    setCategories([
      { id: 'cat_groceries', name: 'Groceries & Dining' },
      { id: 'cat_housing', name: 'Housing & Rent' },
      { id: 'cat_utilities', name: 'Utilities & Bills' },
      { id: 'cat_transport', name: 'Transportation' },
      { id: 'cat_entertainment', name: 'Entertainment' },
      { id: 'cat_salary', name: 'Salary & Income' }
    ]);
  }

  // TOPIC: JS Fundamentals - Closures
  // Search filtering using custom debouncer hook that closes over state
  const handleSearchDebounced = useDebounceClosure((term) => {
    if (!term.trim()) {
      setFilteredTx(transactions);
      return;
    }
    const lower = term.toLowerCase();
    setFilteredTx(
      transactions.filter(t => 
        t.description.toLowerCase().includes(lower) ||
        t.category_name.toLowerCase().includes(lower) ||
        t.user_name.toLowerCase().includes(lower)
      )
    );
  }, 250);

  // TOPIC: MongoDB CRUD operations & Embedding vs referencing
  async function openNotesModal(tx) {
    setActiveNotesTx(tx);
    try {
      const notes = await apiFetch(`/transactions/${tx.id}/notes`);
      setNotesList(notes);
    } catch (e) {
      setNotesList([]);
    }
  }

  async function handleAddNote(e) {
    e.preventDefault();
    if (!newNoteText.trim() || !activeNotesTx) return;

    try {
      const newNote = await apiFetch(`/transactions/${activeNotesTx.id}/notes`, {
        method: 'POST',
        body: JSON.stringify({
          content: newNoteText,
          tags: ['user-added']
        })
      });
      setNotesList([newNote, ...notesList]);
      setNewNoteText('');
    } catch (e) {
      console.error(e);
    }
  }

  // TOPIC: Form handling
  async function handleCreateTransaction(e) {
    e.preventDefault();
    try {
      const payload = {
        householdId: 'hh_rivera',
        categoryId: formData.categoryId,
        amount: parseFloat(formData.amount),
        type: formData.type,
        description: formData.description,
        date: formData.date,
        noteContent: formData.noteContent || undefined,
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()) : []
      };

      await apiFetch('/transactions', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      setShowAddModal(false);
      setFormData({ categoryId: 'cat_groceries', amount: '', type: 'expense', description: '', date: new Date().toISOString().split('T')[0], noteContent: '', tags: '' });
      await loadTransactions();
    } catch (err) {
      alert(`Error creating transaction: ${err.message}`);
    }
  }

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '32px 24px' }}>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 700 }}>Household Transactions & Embedded Notes</h1>
          <p style={{ color: '#9ca3af', marginTop: 4 }}>PostgreSQL Relational Ledger + MongoDB Embedded Document Notes</p>
        </div>
        <button className="btn-primary" onClick={() => setShowAddModal(true)}>
          <Plus size={18} /> Add Transaction
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="glass-card" style={{ padding: 16, marginBottom: 24, display: 'flex', gap: 16, alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, background: 'rgba(0,0,0,0.3)', padding: '8px 14px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)' }}>
          <Search size={18} color="#9ca3af" />
          <input
            type="text"
            placeholder="Search by description, category, or household member (Debounced Closure)..."
            onChange={(e) => handleSearchDebounced(e.target.value)}
            style={{ background: 'transparent', border: 'none', color: '#fff', outline: 'none', width: '100%', fontFamily: 'inherit' }}
          />
        </div>
      </div>

      {/* TOPIC: SQL JOINS Transactions Table */}
      <div className="glass-card" style={{ padding: 24 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: '#9ca3af', fontSize: '0.85rem' }}>
              <th style={{ padding: '12px 8px' }}>Date</th>
              <th style={{ padding: '12px 8px' }}>Description</th>
              <th style={{ padding: '12px 8px' }}>Category (SQL JOIN)</th>
              <th style={{ padding: '12px 8px' }}>User (SQL JOIN)</th>
              <th style={{ padding: '12px 8px' }}>Type</th>
              <th style={{ padding: '12px 8px', textAlign: 'right' }}>Amount</th>
              <th style={{ padding: '12px 8px', textAlign: 'center' }}>Mongo Notes</th>
            </tr>
          </thead>
          <tbody>
            {filteredTx.map(tx => (
              <tr key={tx.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <td style={{ padding: '14px 8px', color: '#9ca3af', fontSize: '0.9rem' }}>
                  <Calendar size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                  {tx.date}
                </td>
                <td style={{ padding: '14px 8px', fontWeight: 600 }}>{tx.description}</td>
                <td style={{ padding: '14px 8px', color: '#a5b4fc' }}>{tx.category_name}</td>
                <td style={{ padding: '14px 8px', color: '#9ca3af', fontSize: '0.9rem' }}>
                  <User size={14} style={{ marginRight: 4, verticalAlign: 'middle' }} />
                  {tx.user_name}
                </td>
                <td style={{ padding: '14px 8px' }}>
                  <span className={`badge ${tx.type === 'income' ? 'badge-income' : 'badge-expense'}`}>
                    {tx.type}
                  </span>
                </td>
                <td style={{ padding: '14px 8px', textAlign: 'right', fontWeight: 700, color: tx.type === 'income' ? '#6ee7b7' : '#fca5a5' }}>
                  {tx.type === 'income' ? '+' : '-'}${Number(tx.amount).toFixed(2)}
                </td>
                <td style={{ padding: '14px 8px', textAlign: 'center' }}>
                  <button
                    className="btn-secondary"
                    style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                    onClick={() => openNotesModal(tx)}
                  >
                    <StickyNote size={14} color="#f59e0b" /> Notes
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* TOPIC: MongoDB Embedding vs referencing Notes Modal */}
      {activeNotesTx && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}>
          <div className="glass-card" style={{ width: 500, padding: 24, borderRadius: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontSize: '1.2rem', fontWeight: 600 }}>
                Embedded MongoDB Notes for "{activeNotesTx.description}"
              </h2>
              <button onClick={() => setActiveNotesTx(null)} style={{ background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '1.2rem' }}>✕</button>
            </div>

            <div style={{ maxHeight: 250, overflowY: 'auto', marginBottom: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {notesList.length === 0 ? (
                <p style={{ color: '#9ca3af', fontSize: '0.9rem' }}>No embedded notes for this transaction yet.</p>
              ) : (
                notesList.map((note, idx) => (
                  <div key={idx} style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', padding: 12, borderRadius: 8 }}>
                    <p style={{ fontSize: '0.9rem', color: '#f3f4f6' }}>{note.content}</p>
                    <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                      {(note.tags || []).map((t, i) => (
                        <span key={i} style={{ fontSize: '0.7rem', background: 'rgba(99,102,241,0.2)', color: '#a5b4fc', padding: '2px 6px', borderRadius: 4 }}>
                          #{t}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddNote} style={{ display: 'flex', gap: 10 }}>
              <input
                type="text"
                className="input-field"
                placeholder="Add new embedded note..."
                value={newNoteText}
                onChange={(e) => setNewNoteText(e.target.value)}
              />
              <button type="submit" className="btn-primary" style={{ padding: '8px 16px' }}>Save</button>
            </form>
          </div>
        </div>
      )}

      {/* TOPIC: Form handling New Transaction Modal */}
      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}>
          <div className="glass-card" style={{ width: 480, padding: 24 }}>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: 20 }}>Add New Transaction</h2>
            <form onSubmit={handleCreateTransaction} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: '0.85rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>Description</label>
                <input
                  type="text"
                  className="input-field"
                  required
                  placeholder="e.g. Trader Joe's Organic Groceries"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: '0.85rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>Amount ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input-field"
                    required
                    placeholder="125.50"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.85rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>Type</label>
                  <select
                    className="input-field"
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  >
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>Category</label>
                <select
                  className="input-field"
                  value={formData.categoryId}
                  onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                >
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.85rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>Initial Embedded Mongo Note (Optional)</label>
                <textarea
                  className="input-field"
                  rows={2}
                  placeholder="Freeform note stored inside Mongo document..."
                  value={formData.noteContent}
                  onChange={(e) => setFormData({ ...formData, noteContent: e.target.value })}
                />
              </div>

              <div style={{ display: 'flex', justifyRight: 'flex-end', gap: 10, marginTop: 10 }}>
                <button type="button" className="btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Create Transaction</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
