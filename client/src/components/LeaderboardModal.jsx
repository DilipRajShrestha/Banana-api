import { useEffect, useState } from 'react';
import { Trophy, X } from 'lucide-react';
import { ARCADE_MODES } from '@doraemon-banana/shared';
import { api } from '../services/api.js';

export function LeaderboardModal({ onClose }) {
  const [mode, setMode] = useState('all');
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .getLeaderboard(mode)
      .then((res) => setScores(res.scores || []))
      .catch(() => setScores([]))
      .finally(() => setLoading(false));
  }, [mode]);

  return (
    <div className="dora-modal-backdrop">
      <div className="dora-modal-panel" style={{ maxWidth: 680 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Trophy color="#ffd43b" size={24} />
            <h2 style={{ fontFamily: 'var(--font-display)', margin: 0 }}>22nd-Century Hall of Fame</h2>
          </div>
          <button type="button" className="dora-btn" onClick={onClose} aria-label="Close leaderboard">
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }}>
          <button
            type="button"
            className={`dora-btn ${mode === 'all' ? 'dora-btn-primary' : ''}`}
            onClick={() => setMode('all')}
          >
            All Modes
          </button>
          {Object.values(ARCADE_MODES).map((m) => (
            <button
              key={m.id}
              type="button"
              className={`dora-btn ${mode === m.id ? 'dora-btn-primary' : ''}`}
              onClick={() => setMode(m.id)}
            >
              {m.name}
            </button>
          ))}
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Querying SQLite3 records…</p>
        ) : scores.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No scores recorded for this mode yet. Play a round to claim #1!</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {scores.map((row, index) => (
              <div
                key={row.id}
                className="dora-card"
                style={{
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className="dora-mono" style={{ color: '#ffd43b', fontWeight: 700, width: 26 }}>
                    #{index + 1}
                  </span>
                  <div>
                    <div style={{ fontWeight: 700 }}>{row.player_name}</div>
                    <div className="dora-mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {ARCADE_MODES[row.mode]?.gadgetName || row.mode} • {row.accuracy}% acc • {row.best_streak}🔥
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="dora-pill">RANK {row.grade}</span>
                  <strong style={{ fontFamily: 'var(--font-display)', color: '#ffd43b', fontSize: '1.1rem' }}>
                    {row.score}
                  </strong>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
