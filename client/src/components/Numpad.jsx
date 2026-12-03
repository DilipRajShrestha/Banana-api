import { useEffect } from 'react';
import { EDA_EVENTS } from '@doraemon-banana/shared';
import { eventBus } from '../eda/CustomEventBus.js';

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

export function Numpad({ onSelect, disabled = false, candidateDigits = null }) {
  useEffect(() => {
    function handleKeyDown(e) {
      if (disabled) return;
      if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        eventBus.emit(EDA_EVENTS.AUDIO_PLAY, { sound: 'click' });
        onSelect(Number(e.key));
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabled, onSelect]);

  return (
    <div className="dora-card" style={{ padding: 18 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 12
        }}
      >
        <span className="dora-pill">4D POCKET KEYPAD</span>
        <span className="dora-mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          Keys 0–9
        </span>
      </div>
      <div className="dora-numpad-grid">
        {DIGITS.map((digit) => {
          const hasFilter = Array.isArray(candidateDigits) && candidateDigits.length > 0;
          const isCandidate = hasFilter && candidateDigits.includes(digit);
          const isEliminated = hasFilter && !isCandidate;
          return (
            <button
              key={digit}
              type="button"
              disabled={disabled}
              className={`dora-num-key ${digit === 0 ? 'dora-num-key-zero' : ''}`}
              style={{
                opacity: isEliminated ? 0.28 : 1,
                borderColor: isCandidate ? '#ffd43b' : undefined,
                boxShadow: isCandidate
                  ? '0 5px 0 #05132b, 0 0 16px rgba(255, 212, 59, 0.45)'
                  : undefined
              }}
              onClick={() => {
                eventBus.emit(EDA_EVENTS.AUDIO_PLAY, { sound: 'click' });
                onSelect(digit);
              }}
            >
              {digit}
            </button>
          );
        })}
      </div>
    </div>
  );
}
