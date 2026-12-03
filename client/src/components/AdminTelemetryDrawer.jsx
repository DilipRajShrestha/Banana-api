import { useEffect, useState } from 'react';
import { Activity, Shield, Trash2, X } from 'lucide-react';
import { ROLES } from '@doraemon-banana/shared';
import { eventBus } from '../eda/CustomEventBus.js';
import { api } from '../services/api.js';

export function AdminTelemetryDrawer({ user, onClose }) {
  const [events, setEvents] = useState(() => eventBus.getHistory());
  const [adminData, setAdminData] = useState(null);
  const [adminError, setAdminError] = useState('');

  useEffect(() => {
    const unsub = eventBus.on('*', () => {
      setEvents(eventBus.getHistory());
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (user?.role === ROLES.ADMIN) {
      api
        .getAdminOverview()
        .then(setAdminData)
        .catch((err) => setAdminError(err.message));
    }
  }, [user]);

  async function toggleRole(targetUser) {
    const nextRole = targetUser.role === ROLES.ADMIN ? ROLES.PLAYER : ROLES.ADMIN;
    const res = await api.updateUserRole(targetUser.id, nextRole);
    setAdminData((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === targetUser.id ? res.user : u))
    }));
  }

  return (
    <div className="dora-modal-backdrop">
      <div className="dora-modal-panel" style={{ maxWidth: 740 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Activity color="#38bdf8" size={22} />
            <h2 style={{ fontFamily: 'var(--font-display)', margin: 0 }}>
              EDA EventBus &amp; RBAC Telemetry
            </h2>
          </div>
          <button type="button" className="dora-btn" onClick={onClose} aria-label="Close telemetry">
            <X size={16} />
          </button>
        </div>

        <div style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="dora-pill">LIVE CUSTOM-EVENTBUS PUB/SUB STREAM</span>
            <button
              type="button"
              className="dora-btn"
              onClick={() => {
                eventBus.clearHistory();
                setEvents([]);
              }}
            >
              <Trash2 size={14} /> Clear
            </button>
          </div>
          <div
            className="dora-card dora-mono"
            style={{
              maxHeight: 200,
              overflowY: 'auto',
              padding: 12,
              fontSize: '0.76rem',
              display: 'flex',
              flexDirection: 'column',
              gap: 6
            }}
          >
            {events.length === 0 ? (
              <span style={{ color: 'var(--text-muted)' }}>No EDA events captured yet.</span>
            ) : (
              events.map((ev) => (
                <div key={ev.id} style={{ borderBottom: '1px solid rgba(56,189,248,0.12)', paddingBottom: 4 }}>
                  <span style={{ color: '#ffd43b' }}>{ev.eventName}</span>{' '}
                  <span style={{ color: '#93c5fd' }}>{JSON.stringify(ev.payload)}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <Shield size={16} color="#ffd43b" />
            <span className="dora-pill">ADMIN RBAC CONSOLE</span>
          </div>

          {user?.role !== ROLES.ADMIN ? (
            <div className="dora-card" style={{ padding: 14, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
              Protected by RBAC (`role === &apos;admin&apos;`). Sign in with an Admin account (e.g.{' '}
              <code>admin@doraemon.future</code>) to manage roles and inspect server SQLite telemetry.
            </div>
          ) : adminError ? (
            <div style={{ color: '#fecaca' }}>{adminError}</div>
          ) : !adminData ? (
            <div style={{ color: 'var(--text-muted)' }}>Loading Admin telemetry…</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <span className="dora-pill">Users: {adminData.stats.totalUsers}</span>
                <span className="dora-pill">Matches: {adminData.stats.totalMatches}</span>
                <span className="dora-pill">Top Score: {adminData.stats.topScore}</span>
              </div>

              <div className="dora-card" style={{ padding: 12, maxHeight: 200, overflowY: 'auto' }}>
                {adminData.users.map((u) => (
                  <div
                    key={u.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '6px 0',
                      borderBottom: '1px solid rgba(56,189,248,0.12)'
                    }}
                  >
                    <div>
                      <strong>{u.display_name}</strong>{' '}
                      <span className="dora-mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        ({u.email || u.avatar_type})
                      </span>
                    </div>
                    <button
                      type="button"
                      className={`dora-btn ${u.role === ROLES.ADMIN ? 'dora-btn-bell' : ''}`}
                      onClick={() => toggleRole(u)}
                    >
                      {u.role.toUpperCase()}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
