import { useEffect } from 'react';
import { EDA_EVENTS } from '@doraemon-banana/shared';
import { eventBus } from '../eda/CustomEventBus.js';

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

export function Numpad({ onSelect, disabled = false }) {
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
        {DIGITS.map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={disabled}
            className={`dora-num-key ${digit === 0 ? 'dora-num-key-zero' : ''}`}
            onClick={() => {
              eventBus.emit(EDA_EVENTS.AUDIO_PLAY, { sound: 'click' });
              onSelect(digit);
            }}
          >
            {digit}
          </button>
        ))}
      </div>
    </div>
  );
}
