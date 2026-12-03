import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { DORAEMON_TELEMETRY_LINES, EDA_EVENTS } from '@doraemon-banana/shared';
import { eventBus } from '../eda/CustomEventBus.js';

/**
 * 3D-styled Cyber-Doraemon 22nd-Century Gadget Scientist centerpiece
 * with interactive gaze-tracking eyes, pulsing Golden Bell Arc Reactor,
 * spinning Bamboo-Copter, revolving holographic 4D rings, and speech telemetry.
 */
export function DoraemonCenterpiece() {
  const containerRef = useRef(null);
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const [lineIndex, setLineIndex] = useState(0);

  useEffect(() => {
    function handleMove(e) {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / 260));
      const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / 260));
      setGaze({ x: dx * 5.5, y: dy * 4.5 });
    }
    window.addEventListener('mousemove', handleMove);
    return () => window.removeEventListener('mousemove', handleMove);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setLineIndex((idx) => (idx + 1) % DORAEMON_TELEMETRY_LINES.length);
    }, 4800);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      ref={containerRef}
      className="dora-card"
      onClick={() => {
        eventBus.emit(EDA_EVENTS.AUDIO_PLAY, { sound: 'sparkle' });
        setLineIndex((idx) => (idx + 1) % DORAEMON_TELEMETRY_LINES.length);
      }}
      style={{
        position: 'relative',
        padding: '24px 20px 20px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        cursor: 'pointer',
        overflow: 'hidden',
        background:
          'radial-gradient(circle at 50% 42%, rgba(0, 150, 230, 0.28), rgba(7, 20, 44, 0.94) 72%)'
      }}
      title="Click Doraemon for 4D Pocket telemetry"
    >
      {/* Speech Telemetry Bubble */}
      <motion.div
        key={lineIndex}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          padding: '8px 14px',
          borderRadius: 14,
          background: 'rgba(248, 251, 255, 0.94)',
          color: '#0b1d3a',
          fontSize: '0.84rem',
          fontWeight: 600,
          textAlign: 'center',
          maxWidth: 340,
          boxShadow: '0 8px 24px rgba(0, 150, 230, 0.3)',
          marginBottom: 12,
          zIndex: 3
        }}
      >
        “{DORAEMON_TELEMETRY_LINES[lineIndex]}”
      </motion.div>

      {/* Revolving Holographic Data Rings + 3D Cyber-Doraemon */}
      <div style={{ position: 'relative', width: 256, height: 256, display: 'grid', placeItems: 'center' }}>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 18, ease: 'linear' }}
          style={{
            position: 'absolute',
            inset: 6,
            borderRadius: '50%',
            border: '2px dashed rgba(56, 189, 248, 0.45)',
            boxShadow: 'inset 0 0 28px rgba(0, 150, 230, 0.25)'
          }}
        />
        <motion.div
          animate={{ rotate: -360 }}
          transition={{ repeat: Infinity, duration: 12, ease: 'linear' }}
          style={{
            position: 'absolute',
            inset: 22,
            borderRadius: '50%',
            border: '1.5px solid rgba(255, 212, 59, 0.35)',
            borderTopColor: '#ffd43b'
          }}
        />

        <motion.svg
          viewBox="0 0 220 230"
          width="216"
          height="224"
          animate={{ y: [0, -6, 0] }}
          transition={{ repeat: Infinity, duration: 3.6, ease: 'easeInOut' }}
          style={{ filter: 'drop-shadow(0 16px 24px rgba(0, 150, 230, 0.42))', zIndex: 2 }}
        >
          <defs>
            <radialGradient id="doraHead" cx="38%" cy="32%" r="70%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="55%" stopColor="#0096e6" />
              <stop offset="100%" stopColor="#0055a5" />
            </radialGradient>
            <radialGradient id="bellReactor" cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#fff7ae" />
              <stop offset="55%" stopColor="#ffd43b" />
              <stop offset="100%" stopColor="#d97706" />
            </radialGradient>
          </defs>

          {/* Bamboo-Copter (Takecopter) */}
          <rect x="106" y="16" width="8" height="20" rx="3" fill="#ffd43b" stroke="#92400e" strokeWidth="1.5" />
          <motion.g
            animate={{ scaleX: [1, 0.2, 1] }}
            transition={{ repeat: Infinity, duration: 0.28, ease: 'linear' }}
            style={{ transformOrigin: '110px 16px' }}
          >
            <rect x="70" y="12" width="80" height="7" rx="3.5" fill="#fde047" stroke="#92400e" strokeWidth="1.5" />
          </motion.g>

          {/* Body & 4D Pocket */}
          <path d="M58 158 C54 198, 66 218, 110 218 C154 218, 166 198, 162 158 Z" fill="url(#doraHead)" stroke="#0f172a" strokeWidth="2.5" />
          <ellipse cx="110" cy="186" rx="40" ry="27" fill="#f8fbff" stroke="#cbd5e1" strokeWidth="1.5" />
          {/* 4D Pocket */}
          <path d="M82 184 H138 A28 24 0 0 1 82 184 Z" fill="#e0f2fe" stroke="#0096e6" strokeWidth="2" />

          {/* Head */}
          <circle cx="110" cy="100" r="64" fill="url(#doraHead)" stroke="#0f172a" strokeWidth="2.5" />
          {/* White Face Mask */}
          <ellipse cx="110" cy="112" rx="52" ry="46" fill="#f8fbff" stroke="#0f172a" strokeWidth="2" />

          {/* Gaze-Tracking Eyes */}
          <ellipse cx="93" cy="76" rx="14" ry="17" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
          <ellipse cx="127" cy="76" rx="14" ry="17" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
          <circle cx={93 + gaze.x} cy={76 + gaze.y} r="5.5" fill="#0f172a" />
          <circle cx={127 + gaze.x} cy={76 + gaze.y} r="5.5" fill="#0f172a" />
          <circle cx={91 + gaze.x} cy={74 + gaze.y} r="2" fill="#38bdf8" />
          <circle cx={125 + gaze.x} cy={74 + gaze.y} r="2" fill="#38bdf8" />

          {/* Cyber Nose */}
          <circle cx="110" cy="94" r="8" fill="#e63946" stroke="#7f1d1d" strokeWidth="1.5" />
          <circle cx="107" cy="91" r="2.5" fill="#fecaca" />

          {/* Whiskers & Smile */}
          <line x1="110" y1="102" x2="110" y2="128" stroke="#0f172a" strokeWidth="2" />
          <path d="M82 119 Q110 142 138 119" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
          <g stroke="#334155" strokeWidth="2" strokeLinecap="round">
            <line x1="65" y1="98" x2="88" y2="103" />
            <line x1="62" y1="108" x2="87" y2="109" />
            <line x1="65" y1="118" x2="88" y2="115" />
            <line x1="155" y1="98" x2="132" y2="103" />
            <line x1="158" y1="108" x2="133" y2="109" />
            <line x1="155" y1="118" x2="132" y2="115" />
          </g>

          {/* Red Collar */}
          <rect x="66" y="150" width="88" height="11" rx="5.5" fill="#e63946" stroke="#7f1d1d" strokeWidth="2" />

          {/* Pulsing Golden Bell Arc Reactor */}
          <motion.g
            animate={{ scale: [1, 1.12, 1] }}
            transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
            style={{ transformOrigin: '110px 164px' }}
          >
            <circle cx="110" cy="164" r="12.5" fill="url(#bellReactor)" stroke="#92400e" strokeWidth="2" />
            <line x1="99" y1="162" x2="121" y2="162" stroke="#78350f" strokeWidth="2" />
            <circle cx="110" cy="167" r="3" fill="#451a03" />
          </motion.g>
        </motion.svg>
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
        <span className="dora-pill">MODEL MS-903 • CYBER DORAEMON</span>
        <span className="dora-pill" style={{ color: '#ffd43b', borderColor: 'rgba(255,212,59,0.4)' }}>
          4D POCKET ONLINE
        </span>
      </div>
    </div>
  );
}
