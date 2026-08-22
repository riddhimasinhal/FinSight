// TOPIC: MongoDB Embedding vs referencing
// TOPIC: MongoDB CRUD operations
// TOPIC: Responsive layout & styling

import React, { useState, useEffect } from 'react';
import { apiFetch } from '../utils/api';
import { Lightbulb, Calendar, PiggyBank, Sparkles } from 'lucide-react';

export default function InsightsHistory() {
  const [insights, setInsights] = useState([]);
  const [agentRuns, setAgentRuns] = useState([]);

  useEffect(() => {
    loadData();
  }, []);

  // TOPIC: MongoDB CRUD operations & Embedding vs referencing
  // ARCHITECTURE NOTE: Insights are stored as a standalone referenced MongoDB collection
  // because they grow independently over time and are queried on their own.
  async function loadData() {
    try {
      const [insightsData, runsData] = await Promise.all([
        apiFetch('/ai/insights?householdId=hh_rivera'),
        apiFetch('/ai/agent/runs?householdId=hh_rivera')
      ]);
      setInsights(insightsData);
      setAgentRuns(runsData);
    } catch (e) {
      console.error(e);
    }
  }

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '32px 24px' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 700 }}>AI Insights & Agent Execution Logs (MongoDB)</h1>
        <p style={{ color: '#9ca3af', marginTop: 4 }}>
          Historical record of standalone MongoDB <code style={{ color: '#a5b4fc' }}>insights</code> documents and <code style={{ color: '#a5b4fc' }}>agent_runs</code> logs.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* Standalone Insights */}
        <div className="glass-card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: 16 }}>Stored AI Insights (Referenced Collection)</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {insights.length === 0 ? (
              <p style={{ color: '#9ca3af' }}>No historical insights generated yet. Run the AI Health Check Agent to create one!</p>
            ) : (
              insights.map((ins, idx) => (
                <div key={idx} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', padding: 16, borderRadius: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, marginBottom: 4, color: '#fcd34d' }}>
                    <Lightbulb size={18} />
                    <span>{ins.title}</span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: '#9ca3af', marginBottom: 10 }}>{ins.summary}</p>

                  <ul style={{ paddingLeft: 18, fontSize: '0.8rem', color: '#f3f4f6', display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {(ins.recommendations || []).map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>

                  {ins.potentialSavings > 0 && (
                    <div style={{ marginTop: 10, fontSize: '0.75rem', color: '#10b981', fontWeight: 600 }}>
                      Potential Savings: ${ins.potentialSavings}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Agent Run Logs */}
        <div className="glass-card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: 16 }}>Multi-Step Agent Execution Logs (agent_runs)</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {agentRuns.length === 0 ? (
              <p style={{ color: '#9ca3af' }}>No agent execution runs recorded yet.</p>
            ) : (
              agentRuns.map((run, idx) => (
                <div key={idx} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', padding: 16, borderRadius: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', fontWeight: 600, marginBottom: 8 }}>
                    <span style={{ color: '#a5b4fc' }}>Run ID: {run.runId}</span>
                    <span className="badge badge-income">{run.status}</span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#9ca3af' }}>
                    Steps Executed: {run.steps?.length || 0} | Tokens Used: {run.tokensUsed} | Cost: ${run.estimatedCost}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
