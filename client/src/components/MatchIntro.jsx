import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { EDA_EVENTS } from '@doraemon-banana/shared';
import { eventBus } from '../eda/CustomEventBus.js';

const STEPS = ['3', '2', '1', 'SOLVE!'];

export function MatchIntro({ modeName, onComplete }) {
  const [stepIndex, setStepIndex] = useState(0);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const label = STEPS[stepIndex];
    eventBus.emit(EDA_EVENTS.COUNTDOWN_TICK, { label });

    const delay = label === 'SOLVE!' ? 520 : 620;
    const timer = setTimeout(() => {
      if (stepIndex + 1 >= STEPS.length) {
        onCompleteRef.current();
      } else {
        setStepIndex((i) => i + 1);
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [stepIndex]);

  useEffect(() => {
    function onKey(e) {
      if (e.code === 'Space') {
        e.preventDefault();
        onCompleteRef.current();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const currentLabel = STEPS[stepIndex];

  return (
    <div
      className="dora-modal-backdrop"
      style={{
        background:
          'radial-gradient(circle at center, rgba(0, 150, 230, 0.32), rgba(3, 9, 22, 0.94) 68%)'
      }}
    >
      <div style={{ textAlign: 'center', position: 'relative' }}>
        <div className="dora-pill" style={{ marginBottom: 18 }}>
          DOOR OPENING • {modeName.toUpperCase()}
        </div>
        <AnimatePresence mode="wait">
          <motion.div
            key={currentLabel}
            initial={{ scale: 0.4, opacity: 0, rotate: -8 }}
            animate={{ scale: 1.1, opacity: 1, rotate: 0 }}
            exit={{ scale: 1.7, opacity: 0 }}
            transition={{ duration: 0.36 }}
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: currentLabel === 'SOLVE!' ? 'clamp(3.2rem, 8vw, 5.2rem)' : '6rem',
              fontWeight: 700,
              color: currentLabel === 'SOLVE!' ? '#ffd43b' : '#ffffff',
              textShadow: '0 0 36px rgba(56, 189, 248, 0.75)'
            }}
          >
            {currentLabel}
          </motion.div>
        </AnimatePresence>
        <p style={{ color: 'var(--text-muted)', marginTop: 18, fontSize: '0.9rem' }}>
          Press <kbd className="dora-mono">SPACE</kbd> to warp straight in
        </p>
      </div>
    </div>
  );
}
