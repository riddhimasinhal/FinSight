// TOPIC: Multi-step agent
// TOPIC: Function calling / tool use
// TOPIC: Streaming responses
// TOPIC: Structured outputs
// TOPIC: JS Fundamentals - Event loop
// TOPIC: Responsive layout & styling

import React, { useState } from 'react';
import { apiFetch } from '../utils/api';
import { scheduleNonBlockingUpdate } from '../utils/eventLoopDemo';
import { BrainCircuit, Play, CheckCircle2, Loader2, Sparkles, ShieldCheck, DollarSign, Layers } from 'lucide-react';

export default function HealthCheckAgent() {
  const [prompt, setPrompt] = useState('Run full household financial health check');
  const [running, setRunning] = useState(false);
  const [agentSteps, setAgentSteps] = useState([]);
  const [report, setReport] = useState(null);

  // Streaming output state
  const [streamingText, setStreamingText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);

  // TOPIC: Multi-step agent & Function calling / tool use
  async function triggerHealthCheck() {
    setRunning(true);
    setAgentSteps([]);
    setReport(null);
    setStreamingText('');

    try {
      // Step-by-step visual animation simulation for multi-step timeline
      setAgentSteps([
        { stepNumber: 1, name: 'Fetch Recent Transactions', toolCall: 'getTransactions({ householdId: "hh_rivera" })', status: 'running' }
      ]);

      const res = await apiFetch('/ai/agent/health-check', {
        method: 'POST',
        body: JSON.stringify({
          householdId: 'hh_rivera',
          prompt
        })
      });

      setAgentSteps(res.steps);
      setReport(res.structuredReport);
    } catch (err) {
      alert(`Agent execution failed: ${err.message}`);
    } finally {
      setRunning(false);
    }
  }

  // TOPIC: Streaming responses & JS Fundamentals - Event loop
  async function triggerTokenStreaming() {
    setIsStreaming(true);
    setStreamingText('');

    try {
      const response = await fetch('http://localhost:5000/api/v1/ai/stream-insight', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('finsight_token')}`
        },
        body: JSON.stringify({ prompt, contextData: {} })
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const textChunk = decoder.decode(value);
        const lines = textChunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.substring(6));
              if (data.token) {
                // TOPIC: JS Fundamentals - Event loop
                // Non-blocking update using Event Loop macro-task scheduling
                scheduleNonBlockingUpdate(() => {
                  setStreamingText(prev => prev + data.token);
                }, 0);
              }
            } catch (e) {}
          }
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsStreaming(false);
    }
  }

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '32px 24px' }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: 700 }}>Multi-Step AI Financial Health Check Agent</h1>
        <p style={{ color: '#9ca3af', marginTop: 4 }}>
          Autonomous multi-step agent executing tool calls across relational ledgers, vector RAG documents, and Zod-validated structured outputs.
        </p>
      </div>

      {/* Control Box */}
      <div className="glass-card" style={{ padding: 24, marginBottom: 32 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <input
            type="text"
            className="input-field"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Agent Instruction Prompt..."
            style={{ flex: 1 }}
          />
          <button className="btn-primary" onClick={triggerHealthCheck} disabled={running}>
            {running ? <Loader2 size={18} className="animate-pulse-slow" /> : <Play size={18} />}
            {running ? 'Agent Executing...' : 'Execute Multi-Step Agent'}
          </button>
          <button className="btn-secondary" onClick={triggerTokenStreaming} disabled={isStreaming}>
            <Sparkles size={18} color="#6366f1" />
            {isStreaming ? 'Streaming...' : 'Stream Token Output (SSE)'}
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        {/* TOPIC: Multi-step agent Visible Steps Timeline */}
        <div className="glass-card" style={{ padding: 24 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 600, marginBottom: 16 }}>Visible Intermediate Execution Steps</h2>

          {agentSteps.length === 0 ? (
            <p style={{ color: '#9ca3af', fontSize: '0.9rem' }}>Click "Execute Multi-Step Agent" above to run the 4-step workflow.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {agentSteps.map((step, idx) => (
                <div key={idx} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', padding: 16, borderRadius: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                      <CheckCircle2 size={18} color="#10b981" />
                      <span>Step {step.stepNumber}: {step.name}</span>
                    </div>
                    <span style={{ fontSize: '0.75rem', background: 'rgba(99,102,241,0.2)', color: '#a5b4fc', padding: '2px 8px', borderRadius: 4 }}>
                      {step.toolCall}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.85rem', color: '#9ca3af', marginTop: 4 }}>{step.resultSummary}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* TOPIC: Structured outputs & Streaming Output Card */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Structured Output Card */}
          {report && (
            <div className="glass-card" style={{ padding: 24, border: '1px solid rgba(99,102,241,0.4)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <ShieldCheck size={24} color="#6366f1" />
                <h2 style={{ fontSize: '1.25rem', fontWeight: 700 }}>{report.title || 'Structured Health Report'}</h2>
              </div>
              <p style={{ color: '#9ca3af', fontSize: '0.9rem', marginBottom: 16 }}>{report.summary}</p>

              <h3 style={{ fontSize: '0.95rem', fontWeight: 600, color: '#a5b4fc', marginBottom: 8 }}>Actionable Recommendations:</h3>
              <ul style={{ paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.85rem', color: '#f3f4f6', marginBottom: 16 }}>
                {(report.recommendations || []).map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>

              {report.potentialSavings > 0 && (
                <div style={{ padding: 12, borderRadius: 8, background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', color: '#6ee7b7', fontWeight: 600, fontSize: '0.9rem' }}>
                  Estimated Monthly Potential Savings: ${report.potentialSavings.toFixed(2)}
                </div>
              )}
            </div>
          )}

          {/* TOPIC: Streaming responses Token Stream Output Container */}
          {streamingText && (
            <div className="glass-card" style={{ padding: 24 }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: 12, color: '#fcd34d' }}>
                Live SSE Token Stream Output:
              </h2>
              <pre style={{
                fontFamily: 'monospace',
                fontSize: '0.85rem',
                color: '#6ee7b7',
                whiteSpace: 'pre-wrap',
                background: 'rgba(0,0,0,0.4)',
                padding: 16,
                borderRadius: 8
              }}>
                {streamingText}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
