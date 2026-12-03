import { AnimatePresence, motion } from 'framer-motion';

export function FloatingPoints({ popups = [] }) {
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
        zIndex: 20
      }}
    >
      <AnimatePresence>
        {popups.map((item) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 24, scale: 0.7 }}
            animate={{ opacity: 1, y: -48, scale: 1.12 }}
            exit={{ opacity: 0, y: -92, scale: 0.95 }}
            transition={{ duration: 0.85, ease: 'easeOut' }}
            style={{
              position: 'absolute',
              left: '50%',
              top: '45%',
              transform: 'translateX(-50%)',
              padding: '8px 18px',
              borderRadius: 999,
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: '1.35rem',
              letterSpacing: '0.03em',
              color: item.correct ? '#1e293b' : '#ffffff',
              background: item.correct
                ? 'linear-gradient(135deg, #ffd43b, #fbbf24)'
                : 'linear-gradient(135deg, #e63946, #b91c1c)',
              boxShadow: item.correct
                ? '0 10px 30px rgba(255, 212, 59, 0.5)'
                : '0 10px 30px rgba(230, 57, 70, 0.5)',
              whiteSpace: 'nowrap'
            }}
          >
            {item.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
