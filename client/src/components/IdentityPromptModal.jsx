import { useState } from 'react';
import { KeyRound, ShieldCheck, Sparkles, UserPlus, X } from 'lucide-react';
import { api } from '../services/api.js';
import { GoogleSignInButton } from './GoogleSignInButton.jsx';

export function IdentityPromptModal({ onClose, onAuthenticated }) {
  const [tab, setTab] = useState('login'); // login | register | guest
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [guestName, setGuestName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      let res;
      if (tab === 'login') {
        res = await api.login({ email, password });
      } else if (tab === 'register') {
        res = await api.register({ email, password, displayName });
      } else {
        res = await api.loginGuest(guestName);
      }
      onAuthenticated(res.user);
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleCredential(credential) {
    setError('');
    setLoading(true);
    try {
      const res = await api.loginGoogle(credential);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err.message || 'Google Sign-In failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="dora-modal-backdrop">
      <div className="dora-modal-panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div>
            <span className="dora-pill">VIRTUAL IDENTITY GATEWAY</span>
            <h2 style={{ fontFamily: 'var(--font-display)', margin: '8px 0 0', fontSize: '1.5rem' }}>
              Doraemon Passport Sign-In
            </h2>
          </div>
          <button type="button" className="dora-btn" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <button
            type="button"
            className={`dora-btn ${tab === 'login' ? 'dora-btn-primary' : ''}`}
            style={{ flex: 1 }}
            onClick={() => {
              setTab('login');
              setError('');
            }}
          >
            <KeyRound size={15} /> Sign In
          </button>
          <button
            type="button"
            className={`dora-btn ${tab === 'register' ? 'dora-btn-primary' : ''}`}
            style={{ flex: 1 }}
            onClick={() => {
              setTab('register');
              setError('');
            }}
          >
            <UserPlus size={15} /> Register
          </button>
          <button
            type="button"
            className={`dora-btn ${tab === 'guest' ? 'dora-btn-bell' : ''}`}
            style={{ flex: 1 }}
            onClick={() => {
              setTab('guest');
              setError('');
            }}
          >
            <Sparkles size={15} /> Guest
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {tab === 'register' && (
            <input
              className="dora-input"
              placeholder="Gadgeteer Name (e.g. Nobita Nobi)"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
          )}

          {tab !== 'guest' ? (
            <>
              <input
                className="dora-input"
                type="email"
                placeholder="Email (e.g. nobita@doraemon.future)"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <input
                className="dora-input"
                type="password"
                placeholder="Password (min 6 chars)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </>
          ) : (
            <input
              className="dora-input"
              placeholder="Optional Guest Callsign (auto-generated if empty)"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
            />
          )}

          {error && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 12,
                background: 'rgba(230, 57, 70, 0.18)',
                border: '1px solid rgba(230, 57, 70, 0.5)',
                color: '#fecaca',
                fontSize: '0.86rem'
              }}
            >
              {error}
            </div>
          )}

          <button type="submit" className="dora-btn dora-btn-primary" disabled={loading}>
            {loading
              ? 'Verifying 4D Credentials…'
              : tab === 'login'
                ? 'Unlock Lab (HttpOnly JWT)'
                : tab === 'register'
                  ? 'Create Gadgeteer Passport'
                  : 'Enter as Cryptographic Guest'}
          </button>
        </form>

        <div style={{ margin: '16px 0 12px', textAlign: 'center', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          — OR FEDERATED OIDC —
        </div>

        <GoogleSignInButton onCredential={handleGoogleCredential} onError={setError} />

        <div
          style={{
            marginTop: 14,
            padding: '10px 12px',
            borderRadius: 12,
            background: 'rgba(255, 212, 59, 0.08)',
            border: '1px solid rgba(255, 212, 59, 0.25)',
            fontSize: '0.78rem',
            color: '#fde68a',
            display: 'flex',
            alignItems: 'center',
            gap: 8
          }}
        >
          <ShieldCheck size={16} style={{ flexShrink: 0 }} />
          <span>
            Demo RBAC Admin: <code>admin@doraemon.future</code> / <code>Doraemon22nd!</code>
          </span>
        </div>
      </div>
    </div>
  );
}
