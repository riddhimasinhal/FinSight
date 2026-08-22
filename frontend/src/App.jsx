// TOPIC: Client-side routing
// TOPIC: Responsive layout & styling

import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import BudgetsGoals from './pages/BudgetsGoals';
import DocumentsRAG from './pages/DocumentsRAG';
import HealthCheckAgent from './pages/HealthCheckAgent';
import InsightsHistory from './pages/InsightsHistory';
import AdminPanel from './pages/AdminPanel';
import Login from './pages/Login';

export default function App() {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem('finsight_token');
    return token ? { id: 'usr_alex', name: 'Alex Rivera (Owner)', role: 'owner', email: 'alex@finsight.app' } : null;
  });

  function handleLogout() {
    localStorage.removeItem('finsight_token');
    setUser(null);
  }

  if (!user) {
    return <Login onLoginSuccess={(userData) => setUser(userData)} />;
  }

  return (
    <BrowserRouter>
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Navbar user={user} onLogout={handleLogout} />
        <main style={{ flex: 1 }}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/budgets" element={<BudgetsGoals user={user} />} />
            <Route path="/documents" element={<DocumentsRAG />} />
            <Route path="/agent" element={<HealthCheckAgent />} />
            <Route path="/insights" element={<InsightsHistory />} />
            <Route path="/admin" element={<AdminPanel />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}
