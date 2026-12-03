import { EDA_EVENTS } from '@doraemon-banana/shared';
import { eventBus } from '../eda/CustomEventBus.js';

/**
 * Web Audio API Polyphonic Synthesizer driven purely by CustomEventBus signals.
 * Generates 22nd-century Doraemon gadget tones (bell chimes, 4D pocket sparkles,
 * Time-Machine countdown ticks, and victory fanfares) with zero audio asset files.
 */
class WebAudioSoundEngine {
  constructor(bus) {
    this.bus = bus;
    this.ctx = null;
    this.muted = false;
    this.unsubscribers = [];
    this.initialized = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone({ freq = 440, type = 'sine', duration = 0.14, gain = 0.12, delay = 0, slideTo = null }) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
    }

    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain, start + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(env);
    env.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  playPocketSparkle() {
    this.playTone({ freq: 587.33, type: 'sine', duration: 0.09, gain: 0.07, delay: 0 });
    this.playTone({ freq: 880, type: 'triangle', duration: 0.11, gain: 0.06, delay: 0.05 });
  }

  playBellCorrect(streak = 1) {
    const pitchBoost = Math.min(streak * 22, 220);
    this.playTone({ freq: 659.25 + pitchBoost, type: 'triangle', duration: 0.12, gain: 0.12, delay: 0 });
    this.playTone({ freq: 987.77 + pitchBoost, type: 'sine', duration: 0.18, gain: 0.11, delay: 0.06 });
    if (streak >= 3) {
      this.playTone({ freq: 1318.5 + pitchBoost, type: 'sine', duration: 0.22, gain: 0.09, delay: 0.12 });
    }
  }

  playWrongBoing() {
    this.playTone({ freq: 240, type: 'square', duration: 0.16, gain: 0.07, delay: 0, slideTo: 120 });
    this.playTone({ freq: 180, type: 'sawtooth', duration: 0.2, gain: 0.05, delay: 0.08, slideTo: 95 });
  }

  playCountdownTick(step) {
    if (step === 'SOLVE!') {
      this.playTone({ freq: 523.25, type: 'square', duration: 0.12, gain: 0.09, delay: 0 });
      this.playTone({ freq: 783.99, type: 'triangle', duration: 0.16, gain: 0.1, delay: 0.07 });
      this.playTone({ freq: 1046.5, type: 'sine', duration: 0.28, gain: 0.12, delay: 0.14 });
    } else {
      this.playTone({ freq: 440, type: 'sine', duration: 0.1, gain: 0.08, delay: 0 });
    }
  }

  playVictoryFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone({ freq: n, type: 'triangle', duration: 0.24, gain: 0.11, delay: idx * 0.09 });
    });
  }

  playClick() {
    this.playTone({ freq: 720, type: 'sine', duration: 0.045, gain: 0.05 });
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  init() {
    if (this.initialized) return;
    this.initialized = true;

    this.unsubscribers.push(
      this.bus.on(EDA_EVENTS.PUZZLE_LOADED, () => this.playPocketSparkle()),
      this.bus.on(EDA_EVENTS.PUZZLE_ANSWERED, ({ correct, streak }) => {
        if (correct) this.playBellCorrect(streak || 1);
        else this.playWrongBoing();
      }),
      this.bus.on(EDA_EVENTS.COUNTDOWN_TICK, ({ label }) => this.playCountdownTick(label)),
      this.bus.on(EDA_EVENTS.GAME_ENDED, () => this.playVictoryFanfare()),
      this.bus.on(EDA_EVENTS.AUDIO_PLAY, ({ sound }) => {
        if (sound === 'click') this.playClick();
        else if (sound === 'sparkle') this.playPocketSparkle();
        else if (sound === 'fanfare') this.playVictoryFanfare();
      })
    );
  }

  destroy() {
    for (const unsub of this.unsubscribers) unsub();
    this.unsubscribers = [];
    this.initialized = false;
  }
}

export const soundEngine = new WebAudioSoundEngine(eventBus);
