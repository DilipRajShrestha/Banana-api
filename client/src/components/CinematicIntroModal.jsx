import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Pause, Play, SkipForward } from 'lucide-react';
import { EDA_EVENTS } from '@doraemon-banana/shared';
import { eventBus } from '../eda/CustomEventBus.js';

const DURATION_MS = 6500;

const SCENES = [
  { at: 0, title: 'YEAR 2112 • TOKYO MATSUSHIBA LAB', sub: 'Initializing 4D Pocket Quantum Decoder…' },
  { at: 0.34, title: 'ANYWHERE DOOR LINK ESTABLISHED', sub: 'Bridging Marc Conrad’s Banana Matrix with HMAC-SHA256…' },
  { at: 0.68, title: 'WELCOME, GADGETEER', sub: 'Solve fast. Stack Dorayaki combos. Defend the timeline!' }
];

/**
 * Full-screen AAA theater-style intro sequence featuring animated time-tunnel canvas,
 * ambient backlight glow, interactive progress scrubber, and skip-to-dashboard transition.
 */
export function CinematicIntroModal({ onClose }) {
  const canvasRef = useRef(null);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!playing) return undefined;
    let last = performance.now();
    let rafId;

    const tick = (now) => {
      const dt = now - last;
      last = now;
      setProgress((prev) => {
        const next = Math.min(1, prev + dt / DURATION_MS);
        if (next >= 1) {
          setTimeout(onClose, 260);
        }
        return next;
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing, onClose]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let rafId;
    let angle = 0;

    const draw = () => {
      const w = (canvas.width = canvas.clientWidth);
      const h = (canvas.height = canvas.clientHeight);
      ctx.fillStyle = '#040b1a';
      ctx.fillRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      angle += playing ? 0.015 : 0.002;

      for (let i = 1; i <= 16; i += 1) {
        const radius = ((i * 28 + angle * 180) % 440) + 12;
        const alpha = Math.max(0.05, 1 - radius / 450);
        ctx.strokeStyle = i % 3 === 0 ? `rgba(255, 212, 59, ${alpha * 0.7})` : `rgba(56, 189, 248, ${alpha * 0.75})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, angle + i * 0.2, angle + i * 0.2 + Math.PI * 1.45);
        ctx.stroke();
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [playing]);

  const activeScene =
    [...SCENES].reverse().find((s) => progress >= s.at) || SCENES[0];

  return (
    <div
      className="dora-modal-backdrop"
      style={{
        background: 'rgba(2, 6, 18, 0.95)',
        padding: 20
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        style={{
          width: '100%',
          maxWidth: 860,
          borderRadius: 26,
          overflow: 'hidden',
          border: '1px solid rgba(56, 189, 248, 0.45)',
          boxShadow: '0 0 90px rgba(0, 150, 230, 0.45)',
          background: '#050d20'
        }}
      >
        <div style={{ position: 'relative', height: 400 }}>
          <canvas ref={canvasRef} style={{ width: '100%', height: '100%', display: 'block' }} />
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 28,
              textAlign: 'center',
              background: 'radial-gradient(circle, transparent 25%, rgba(4, 11, 26, 0.72) 100%)'
            }}
          >
            <div style={{ fontSize: 54, marginBottom: 10 }}>🔔</div>
            <div className="dora-pill" style={{ marginBottom: 14 }}>
              DORAEMON 22ND-CENTURY CINEMA BRIEFING
            </div>
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(1.6rem, 3.6vw, 2.5rem)',
                margin: '0 0 10px',
                color: '#ffffff'
              }}
            >
              {activeScene.title}
            </h2>
            <p style={{ color: '#bae6fd', fontSize: '1.04rem', maxWidth: 540, margin: 0 }}>
              {activeScene.sub}
            </p>
          </div>
        </div>

        {/* Theater Controls & Scrubber */}
        <div
          style={{
            padding: '16px 22px',
            background: 'rgba(8, 22, 48, 0.95)',
            display: 'flex',
            alignItems: 'center',
            gap: 14
          }}
        >
          <button
            type="button"
            className="dora-btn"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause intro' : 'Play intro'}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>

          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(progress * 100)}
            onChange={(e) => setProgress(Number(e.target.value) / 100)}
            style={{ flex: 1, accentColor: '#38bdf8' }}
            aria-label="Intro progress scrubber"
          />

          <button
            type="button"
            className="dora-btn dora-btn-primary"
            onClick={() => {
              eventBus.emit(EDA_EVENTS.AUDIO_PLAY, { sound: 'sparkle' });
              onClose();
            }}
          >
            Enter Lab <SkipForward size={16} />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
