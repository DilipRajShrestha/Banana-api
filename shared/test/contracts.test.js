import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ARCADE_MODES,
  DUEL_DURATIONS,
  calculateGrade,
  computePointsForCorrect,
  validateAnswerSubmission,
  validateLoginInput,
  validateRegisterInput,
  validateRoomConfig
} from '../src/index.js';

test('ARCADE_MODES exposes all 5 expected modes', () => {
  assert.deepEqual(
    Object.keys(ARCADE_MODES).sort(),
    ['perfect_10', 'practice', 'speed_rush', 'survival', 'time_attack']
  );
});

test('validateRegisterInput validates email, password, and displayName', () => {
  const bad = validateRegisterInput({ email: 'not-an-email', password: '123', displayName: 'A' });
  assert.equal(bad.valid, false);
  assert.equal(bad.errors.length, 3);

  const ok = validateRegisterInput({
    email: 'Nobita@Future.jp',
    password: 'password123',
    displayName: 'Nobita Nobi'
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.data.email, 'nobita@future.jp');
});

test('validateLoginInput checks required fields', () => {
  assert.equal(validateLoginInput({ email: '', password: '' }).valid, false);
  assert.equal(validateLoginInput({ email: 'dora@future.jp', password: 'secret' }).valid, true);
});

test('validateAnswerSubmission enforces 0-9 digit and token format', () => {
  assert.equal(validateAnswerSubmission({ token: 'badtoken', answer: 5 }).valid, false);
  assert.equal(validateAnswerSubmission({ token: 'abc.def', answer: 10 }).valid, false);
  const ok = validateAnswerSubmission({ token: 'abc.def', answer: '7', responseMs: 1234.6 });
  assert.equal(ok.valid, true);
  assert.equal(ok.data.answer, 7);
  assert.equal(ok.data.responseMs, 1235);
});

test('validateRoomConfig allows only 3, 5, 7 min duels', () => {
  for (const d of DUEL_DURATIONS) {
    assert.equal(validateRoomConfig({ durationSec: d }).valid, true);
  }
  assert.equal(validateRoomConfig({ durationSec: 999 }).valid, false);
});

test('computePointsForCorrect scales with speed and streak', () => {
  const slowBase = computePointsForCorrect(0, 6000);
  const fastStreak = computePointsForCorrect(6, 1000);
  assert.equal(slowBase, 100);
  assert.ok(fastStreak > slowBase);
});

test('calculateGrade returns S/A/B/C/D tiers accurately', () => {
  assert.equal(calculateGrade(2000, 95).grade, 'S');
  assert.equal(calculateGrade(1300, 82).grade, 'A');
  assert.equal(calculateGrade(750, 70).grade, 'B');
  assert.equal(calculateGrade(350, 50).grade, 'C');
  assert.equal(calculateGrade(100, 20).grade, 'D');
});
