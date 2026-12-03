import { motion } from 'framer-motion';

/**
 * Dynamic reactive Doraemon avatar reflecting real-time player streak:
 * - calm (streak 0, idle)
 * - focused (streak 1-2)
 * - celebratory (streak >= 3)
 * - disappointed (last answer wrong)
 */
export function DoraemonReactionAvatar({ mood = 'calm', streak = 0 }) {
  const labelMap = {
    calm: 'Standing By',
    focused: `Locked In (${streak}🔥)`,
    celebratory: `Dorayaki Boost! (${streak}🔥)`,
    disappointed: 'Oops! Mouse Alert!'
  };

  const accentMap = {
    calm: '#38bdf8',
    focused: '#0096e6',
    celebratory: '#ffd43b',
    disappointed: '#e63946'
  };

  return (
    <motion.div
      key={mood}
      initial={{ scale: 0.94 }}
      animate={{ scale: 1 }}
      className="dora-card"
      style={{
        padding: '14px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: 14,
        borderColor: accentMap[mood] || accentMap.calm
      }}
    >
      <svg viewBox="0 0 80 80" width="56" height="56" style={{ flexShrink: 0 }}>
        <circle cx="40" cy="40" r="36" fill="#0096e6" stroke="#0f172a" strokeWidth="2.5" />
        <ellipse cx="40" cy="46" rx="29" ry="25" fill="#f8fbff" />
        {mood === 'celebratory' ? (
          <>
            <path d="M23 31 Q29 22 35 31" fill="none" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
            <path d="M45 31 Q51 22 57 31" fill="none" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
          </>
        ) : mood === 'disappointed' ? (
          <>
            <path d="M24 26 L34 34 M34 26 L24 34" stroke="#e63946" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M46 26 L56 34 M56 26 L46 34" stroke="#e63946" strokeWidth="2.8" strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx="30" cy="30" rx="7.5" ry="9" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
            <ellipse cx="50" cy="30" rx="7.5" ry="9" fill="#ffffff" stroke="#0f172a" strokeWidth="2" />
            <circle cx={mood === 'focused' ? 31 : 30} cy="31" r="3" fill="#0f172a" />
            <circle cx={mood === 'focused' ? 49 : 50} cy="31" r="3" fill="#0f172a" />
          </>
        )}
        <circle cx="40" cy="40" r="4.8" fill="#e63946" />
        {mood === 'disappointed' ? (
          <path d="M27 57 Q40 48 53 57" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
        ) : (
          <path d="M26 51 Q40 62 54 51" fill="none" stroke="#0f172a" strokeWidth="2.5" strokeLinecap="round" />
        )}
      </svg>

      <div>
        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
          DORAEMON TELEMETRY
        </div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', color: accentMap[mood] }}>
          {labelMap[mood] || labelMap.calm}
        </div>
      </div>
    </motion.div>
  );
}
