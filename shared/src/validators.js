import { ARCADE_MODE_IDS, DUEL_DURATIONS, GRADE_TIERS } from './constants.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROOM_CODE_RE = /^[A-Z0-9]{4,10}$/;

export function validateRegisterInput(payload = {}) {
  const errors = [];
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';
  const displayName = typeof payload.displayName === 'string' ? payload.displayName.trim() : '';

  if (!EMAIL_RE.test(email)) {
    errors.push('Valid email address is required.');
  }
  if (password.length < 6 || password.length > 72) {
    errors.push('Password must be between 6 and 72 characters.');
  }
  if (displayName.length < 2 || displayName.length > 28) {
    errors.push('Display name must be between 2 and 28 characters.');
  }

  return {
    valid: errors.length === 0,
    errors,
    data: { email, password, displayName }
  };
}

export function validateLoginInput(payload = {}) {
  const errors = [];
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (!EMAIL_RE.test(email)) {
    errors.push('Valid email address is required.');
  }
  if (!password) {
    errors.push('Password is required.');
  }

  return {
    valid: errors.length === 0,
    errors,
    data: { email, password }
  };
}

export function validateAnswerSubmission(payload = {}) {
  const errors = [];
  const token = typeof payload.token === 'string' ? payload.token.trim() : '';
  const answerNum = Number(payload.answer);
  const responseMs = payload.responseMs !== undefined ? Number(payload.responseMs) : 0;

  if (!token || !token.includes('.')) {
    errors.push('Invalid cryptographic puzzle token.');
  }
  if (!Number.isInteger(answerNum) || answerNum < 0 || answerNum > 9) {
    errors.push('Answer must be an integer between 0 and 9.');
  }
  if (!Number.isFinite(responseMs) || responseMs < 0 || responseMs > 600000) {
    errors.push('Invalid response time telemetry.');
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      token,
      answer: answerNum,
      responseMs: Math.round(responseMs)
    }
  };
}

export function validateRoomConfig(payload = {}) {
  const errors = [];
  const durationSec = Number(payload.durationSec ?? 180);
  if (!DUEL_DURATIONS.includes(durationSec)) {
    errors.push(`Duration must be one of ${DUEL_DURATIONS.join(', ')} seconds.`);
  }
  return {
    valid: errors.length === 0,
    errors,
    data: { durationSec }
  };
}

export function validateRoomCode(code) {
  const normalized = typeof code === 'string' ? code.trim().toUpperCase() : '';
  return {
    valid: ROOM_CODE_RE.test(normalized),
    code: normalized
  };
}

export function validateArcadeMode(mode) {
  return ARCADE_MODE_IDS.includes(mode);
}

export function computeComboMultiplier(streak) {
  if (streak >= 10) return 3.0;
  if (streak >= 6) return 2.5;
  if (streak >= 4) return 2.0;
  if (streak >= 2) return 1.5;
  return 1.0;
}

export function computePointsForCorrect(streak, responseMs = 3000) {
  const base = 100;
  const speedBonus = responseMs > 0 && responseMs < 4000
    ? Math.round(((4000 - responseMs) / 4000) * 60)
    : 0;
  const multiplier = computeComboMultiplier(streak);
  return Math.round((base + speedBonus) * multiplier);
}

export function calculateGrade(score, accuracy) {
  for (const tier of GRADE_TIERS) {
    if (score >= tier.minScore && accuracy >= tier.minAccuracy) {
      return tier;
    }
  }
  return GRADE_TIERS[GRADE_TIERS.length - 1];
}
