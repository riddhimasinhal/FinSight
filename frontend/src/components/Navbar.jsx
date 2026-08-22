// TOPIC: Client-side routing
// TOPIC: Responsive layout & styling

import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Receipt, 
  PieChart, 
  FolderSearch, 
  BrainCircuit, 
  Lightbulb, 
  ShieldAlert, 
  LogOut,
  Sparkles
} from 'lucide-react';

export default function Navbar({ user, onLogout }) {
  const navigate = useNavigate();

  return (
    <nav style={{
      background: 'rgba(13, 19, 33, 0.85)',
      backdropFilter: 'blur(12px)',
      borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      padding: '12px 24px'
    }}>
      <div style={{
        maxWidth: 1280,
        margin: '0 auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between'
      }}>
        {/* Brand Logo */}
        <div 
          onClick={() => navigate('/')}
          style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
        >
          <div style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 16px rgba(99, 102, 241, 0.5)'
          }}>
            <Sparkles size={20} color="#fff" />
          </div>
          <span style={{ fontSize: '1.25rem', fontWeight: 700, letterSpacing: '-0.5px' }}>
            Fin<span style={{ color: '#6366f1' }}>Sight</span>
          </span>
        </div>

        {/* Navigation Links */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <NavLink to="/" className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={18} /> Dashboard
          </NavLink>
          <NavLink to="/transactions" className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}>
            <Receipt size={18} /> Transactions
          </NavLink>
          <NavLink to="/budgets" className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}>
            <PieChart size={18} /> Budgets & Goals
          </NavLink>
          <NavLink to="/documents" className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}>
            <FolderSearch size={18} /> Documents & RAG
          </NavLink>
          <NavLink to="/agent" className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}>
            <BrainCircuit size={18} /> AI Health Agent
          </NavLink>
          <NavLink to="/insights" className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}>
            <Lightbulb size={18} /> Insights Log
          </NavLink>
          <NavLink to="/admin" className={({ isActive }) => `nav-btn ${isActive ? 'active' : ''}`}>
            <ShieldAlert size={18} /> Dev/Admin Metrics
          </NavLink>
        </div>

        {/* User Badge & Logout */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>{user?.name || 'Alex Rivera'}</div>
            <span className="badge badge-role">{user?.role || 'owner'}</span>
          </div>
          <button 
            onClick={onLogout}
            className="btn-secondary" 
            style={{ padding: '8px 12px', fontSize: '0.85rem' }}
            title="Logout"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>

      <style>{`
        .nav-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 8px 14px;
          border-radius: 8px;
          color: #9ca3af;
          text-decoration: none;
          font-size: 0.9rem;
          font-weight: 500;
          transition: all 0.2s ease;
        }
        .nav-btn:hover {
          color: #f3f4f6;
          background: rgba(255, 255, 255, 0.05);
        }
        .nav-btn.active {
          color: #ffffff;
          background: rgba(99, 102, 241, 0.2);
          border: 1px solid rgba(99, 102, 241, 0.3);
        }
      `}</style>
    </nav>
  );
}
