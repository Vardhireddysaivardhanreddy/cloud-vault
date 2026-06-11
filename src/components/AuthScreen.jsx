import React, { useState } from 'react';
import { Cloud, Mail, Lock, User, ArrowRight } from 'lucide-react';
import authService from '../services/AuthService';
import cloudWatchService from '../services/CloudWatchService';

export default function AuthScreen({ onLogin }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let session;
      if (isRegister) {
        if (!name.trim()) throw new Error('Name is required');
        if (password.length < 4) throw new Error('Password must be at least 4 characters');
        session = authService.register(name.trim(), email.trim(), password);
        cloudWatchService.info('USER_REGISTER', { email: email.trim() });
      } else {
        session = authService.login(email.trim(), password);
        cloudWatchService.info('USER_LOGIN', { email: email.trim() });
      }
      onLogin(session.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-bg-orb auth-bg-orb-1" />
      <div className="auth-bg-orb auth-bg-orb-2" />

      <div className="auth-card glass-elevated">
        <div className="auth-logo">
          <div className="auth-logo-icon">
            <Cloud size={24} />
          </div>
          <span className="auth-logo-text">CloudVault</span>
        </div>

        <h2 className="auth-title">
          {isRegister ? 'Create your account' : 'Welcome back'}
        </h2>
        <p className="auth-subtitle">
          {isRegister
            ? 'Start storing your files in the cloud'
            : 'Sign in to access your files'}
        </p>

        {error && <div className="auth-error">{error}</div>}

        <form className="auth-form" onSubmit={handleSubmit}>
          {isRegister && (
            <div className="form-field">
              <label htmlFor="auth-name">Full Name</label>
              <input
                id="auth-name"
                type="text"
                placeholder="Sai Vardhan"
                value={name}
                onChange={e => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-field">
            <label htmlFor="auth-email">Email Address</label>
            <input
              id="auth-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="auth-btn"
            disabled={loading}
          >
            {loading ? 'Please wait...' : (isRegister ? 'Create Account' : 'Sign In')}
            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

        <div className="auth-switch">
          {isRegister ? 'Already have an account?' : "Don't have an account?"}
          <button onClick={() => { setIsRegister(!isRegister); setError(''); }}>
            {isRegister ? 'Sign In' : 'Sign Up'}
          </button>
        </div>
      </div>
    </div>
  );
}
