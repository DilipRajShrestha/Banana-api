import { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { motion } from 'framer-motion';
import { Award, Home, RotateCcw } from 'lucide-react';
import { ARCADE_MODES, calculateGrade } from '@doraemon-banana/shared';
import { api } from '../services/api.js';

export function GameOverModal({ summary, user, onPlayAgain, onExit, onRequireAuth }) {
  const savedOnce = useRef(false);
  const [saveState, setSaveState] = useState('idle'); // idle | saving | saved | guest_needed

  const totalAttempts = summary.correctCount + summary.wrongCount;
  const accuracy = totalAttempts > 0 ? Math.round((summary.correctCount / totalAttempts) * 100) : 0;
  const gradeTier = calculateGrade(summary.score, accuracy);
  const modeInfo = ARCADE_MODES[summary.mode] || ARCADE_MODES.speed_rush;

  useEffect(() => {
    if (gradeTier.grade === 'S' || gradeTier.grade === 'A' || summary.score >= 400) {
      confetti({
        particleCount: 85,
        spread: 72,
        origin: { y: 0.6 },
        colors: ['#0096e6', '#ffd43b', '#e63946', '#ffffff']
      });
    }
  }, [gradeTier.grade, summary.score]);

  useEffect(() => {
    if (savedOnce.current) return;
    if (!user) {
      setSaveState('guest_needed');
      return;
    }
    savedOnce.current = true;
    setSaveState('saving');
    api
      .saveScore({
        mode: summary.mode,
        score: summary.score,
        correctCount: summary.correctCount,
        wrongCount: summary.wrongCount,
        bestStreak: summary.bestStreak,
        avgResponseMs: summary.avgResponseMs
      })
      .then(() => setSaveState('saved'))
      .catch(() => setSaveState('idle'));
  }, [summary, user]);

  return (
    <div className="dora-modal-backdrop">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="dora-modal-panel"
        style={{ textAlign: 'center' }}
      >
        <span className="dora-pill">{modeInfo.gadgetName.toUpperCase()} COMPLETE</span>

        <div
          style={{
            width: 96,
            height: 96,
            margin: '18px auto 12px',
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            fontFamily: 'var(--font-display)',
            fontSize: '3.2rem',
            fontWeight: 700,
            color: '#0b1d3a',
            background: gradeTier.color,
            boxShadow: `0 0 36px ${gradeTier.color}88`
          }}
        >
          {gradeTier.grade}
        </div>

        <h2 style={{ fontFamily: 'var(--font-display)', margin: '0 0 4px', fontSize: '1.65rem' }}>
          {gradeTier.title}
        </h2>
        <p style={{ color: 'var(--text-muted)', margin: '0 0 18px', fontSize: '0.92rem' }}>
          Final Score: <strong style={{ color: '#ffd43b' }}>{summary.score} PTS</strong>
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 1fr)',
            gap: 10,
            marginBottom: 18,
            textAlign: 'left'
          }}
        >
          <div className="dora-card" style={{ padding: 12 }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>ACCURACY</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem' }}>{accuracy}%</div>
          </div>
          <div className="dora-card" style={{ padding: 12 }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>BEST STREAK</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem' }}>
              {summary.bestStreak}🔥
            </div>
          </div>
          <div className="dora-card" style={{ padding: 12 }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>SOLVED / WRONG</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem' }}>
              {summary.correctCount} / {summary.wrongCount}
            </div>
          </div>
          <div className="dora-card" style={{ padding: 12 }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>AVG RESPONSE</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem' }}>
              {summary.avgResponseMs} ms
            </div>
          </div>
        </div>

        <div style={{ marginBottom: 18, fontSize: '0.84rem' }}>
          {saveState === 'saved' && (
            <span style={{ color: '#6ee7b7' }}>
              <Award size={14} style={{ verticalAlign: 'middle' }} /> Score persisted to SQLite3 Leaderboard!
            </span>
          )}
          {saveState === 'saving' && <span style={{ color: 'var(--text-muted)' }}>Saving score…</span>}
          {saveState === 'guest_needed' && (
            <button type="button" className="dora-btn dora-btn-bell" onClick={onRequireAuth}>
              Sign in or create Guest Passport to save score
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="dora-btn" style={{ flex: 1 }} onClick={onExit}>
            <Home size={16} /> Dashboard
          </button>
          <button type="button" className="dora-btn dora-btn-primary" style={{ flex: 1 }} onClick={onPlayAgain}>
            <RotateCcw size={16} /> Play Again
          </button>
        </div>
      </motion.div>
    </div>
  );
}
