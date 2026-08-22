// TOPIC: Password hashing
// TOPIC: JWT issuance & verification
// TOPIC: OAuth / 3rd-party login
// TOPIC: Form handling
// TOPIC: Responsive layout & styling

import React, { useState } from 'react';
import { apiFetch } from '../utils/api';
import { Sparkles, Lock, Mail, User, ShieldCheck } from 'lucide-react';

export default function Login({ onLoginSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('alex@finsight.app');
  const [password, setPassword] = useState('Password123!');
  const [name, setName] = useState('Alex Rivera');
  const [error, setError] = useState(null);

  // TOPIC: Password hashing & JWT issuance & verification
  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);

    const endpoint = isRegister ? '/auth/register' : '/auth/login';
    const body = isRegister ? { email, password, name } : { email, password };

    try {
      const data = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(body)
      });

      // Save JWT access token to localStorage
      localStorage.setItem('finsight_token', data.token);
      onLoginSuccess(data.user);
    } catch (err) {
      setError(err.message || 'Authentication failed');
    }
  }

  // TOPIC: OAuth / 3rd-party login
  async function handleGoogleOAuth() {
    try {
      const data = await apiFetch('/auth/google', {
        method: 'POST',
        body: JSON.stringify({
          googleToken: 'mock_google_oauth_token',
          email: 'alex.google@finsight.app',
          name: 'Alex Rivera (Google Auth)'
        })
      });
      localStorage.setItem('finsight_token', data.token);
      onLoginSuccess(data.user);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div className="glass-card" style={{ width: 440, padding: 36, borderRadius: 20 }}>
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{
            width: 48,
            height: 48,
            borderRadius: 14,
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 24px rgba(99, 102, 241, 0.5)',
            marginBottom: 12
          }}>
            <Sparkles size={26} color="#fff" />
          </div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 700 }}>FinSight Platform</h1>
          <p style={{ color: '#9ca3af', fontSize: '0.85rem', marginTop: 4 }}>
            {isRegister ? 'Create your personal finance account' : 'Sign in to access household analytics'}
          </p>
        </div>

        {error && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', padding: 12, borderRadius: 8, color: '#fca5a5', fontSize: '0.85rem', marginBottom: 16 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {isRegister && (
            <div>
              <label style={{ fontSize: '0.85rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>Full Name</label>
              <input
                type="text"
                className="input-field"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}

          <div>
            <label style={{ fontSize: '0.85rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>Email Address</label>
            <input
              type="email"
              className="input-field"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label style={{ fontSize: '0.85rem', color: '#9ca3af', display: 'block', marginBottom: 4 }}>Password</label>
            <input
              type="password"
              className="input-field"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
            {isRegister ? 'Register Account' : 'Sign In with JWT'}
          </button>
        </form>

        {/* TOPIC: OAuth / 3rd-party login */}
        <div style={{ margin: '20px 0', textAlign: 'center', position: 'relative' }}>
          <hr style={{ border: 'none', borderTop: '1px solid rgba(255,255,255,0.1)' }} />
          <span style={{ position: 'absolute', top: -10, left: '50%', transform: 'translateX(-50%)', background: '#0d1321', padding: '0 10px', fontSize: '0.75rem', color: '#9ca3af' }}>
            OR 3RD-PARTY AUTH
          </span>
        </div>

        <button
          type="button"
          className="btn-secondary"
          onClick={handleGoogleOAuth}
          style={{ width: '100%', justifyContent: 'center' }}
        >
          <ShieldCheck size={18} color="#4285F4" /> Continue with Google OAuth
        </button>

        <div style={{ textAlign: 'center', marginTop: 20, fontSize: '0.85rem', color: '#9ca3af' }}>
          {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
          <span
            onClick={() => setIsRegister(!isRegister)}
            style={{ color: '#6366f1', fontWeight: 600, cursor: 'pointer' }}
          >
            {isRegister ? 'Sign In' : 'Register Now'}
          </span>
        </div>
      </div>
    </div>
  );
}
