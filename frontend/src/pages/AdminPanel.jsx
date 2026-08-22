// TOPIC: Token & cost monitoring
// TOPIC: Responsive layout & styling

import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';
import { ShieldAlert, DollarSign, Activity, Cpu, RefreshCw } from 'lucide-react';

export default function AdminPanel() {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadMetrics();
  }, []);

  // TOPIC: Token & cost monitoring
  async function loadMetrics() {
    setLoading(true);
    try {
      const data = await apiFetch('/admin/token-metrics');
      setMetrics(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '32px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 700 }}>LLM Token & Cost Monitoring Admin Panel</h1>
          <p style={{ color: '#9ca3af', marginTop: 4 }}>Real-time token usage analytics & Anthropic API cost accounting per call</p>
        </div>
        <button className="btn-secondary" onClick={loadMetrics}>
          <RefreshCw size={16} /> Refresh Metrics
        </button>
      </div>

      {metrics && (
        <>
          {/* TOPIC: Token & cost monitoring Metric Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20, marginBottom: 32 }}>
            <div className="glass-card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#9ca3af', fontSize: '0.85rem' }}>
                <span>Total LLM Calls</span>
                <Activity size={20} color="#6366f1" />
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 8, color: '#a5b4fc' }}>
                {metrics.totalCalls}
              </div>
            </div>

            <div className="glass-card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#9ca3af', fontSize: '0.85rem' }}>
                <span>Input (Prompt) Tokens</span>
                <Cpu size={20} color="#06b6d4" />
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 8, color: '#67e8f9' }}>
                {metrics.totalInputTokens.toLocaleString()}
              </div>
            </div>

            <div className="glass-card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#9ca3af', fontSize: '0.85rem' }}>
                <span>Output (Completion) Tokens</span>
                <Cpu size={20} color="#8b5cf6" />
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 8, color: '#c084fc' }}>
                {metrics.totalOutputTokens.toLocaleString()}
              </div>
            </div>

            <div className="glass-card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#9ca3af', fontSize: '0.85rem' }}>
                <span>Total Estimated Cost (USD)</span>
                <DollarSign size={20} color="#10b981" />
              </div>
              <div style={{ fontSize: '1.6rem', fontWeight: 700, marginTop: 8, color: '#6ee7b7' }}>
                ${metrics.totalCostUsd.toFixed(5)}
              </div>
            </div>
          </div>

          {/* Recent Call Logs Table */}
          <div className="glass-card" style={{ padding: 24 }}>
            <h2 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: 16 }}>Recent LLM Call Audit Trail</h2>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: '#9ca3af', fontSize: '0.85rem' }}>
                  <th style={{ padding: '12px 8px' }}>Log ID</th>
                  <th style={{ padding: '12px 8px' }}>Call Type</th>
                  <th style={{ padding: '12px 8px' }}>Model</th>
                  <th style={{ padding: '12px 8px' }}>Input Tokens</th>
                  <th style={{ padding: '12px 8px' }}>Output Tokens</th>
                  <th style={{ padding: '12px 8px', textAlign: 'right' }}>Est. Cost ($)</th>
                </tr>
              </thead>
              <tbody>
                {(metrics.recentLogs || []).map((log, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <td style={{ padding: '12px 8px', color: '#9ca3af', fontSize: '0.8rem' }}>{log.id}</td>
                    <td style={{ padding: '12px 8px', fontWeight: 500 }}>
                      <span className="badge badge-role">{log.callType}</span>
                    </td>
                    <td style={{ padding: '12px 8px', color: '#a5b4fc', fontSize: '0.85rem' }}>{log.model}</td>
                    <td style={{ padding: '12px 8px' }}>{log.inputTokens}</td>
                    <td style={{ padding: '12px 8px' }}>{log.outputTokens}</td>
                    <td style={{ padding: '12px 8px', textAlign: 'right', fontWeight: 600, color: '#6ee7b7' }}>
                      ${log.estimatedCostUsd}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
