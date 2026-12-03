export const ROLES = Object.freeze({
  ADMIN: 'admin',
  PLAYER: 'player'
});

export const DUEL_DURATIONS = Object.freeze([180, 300, 420]);

export const ARCADE_MODES = Object.freeze({
  speed_rush: {
    id: 'speed_rush',
    name: 'Speed Rush',
    gadgetName: 'Anywhere Door Rush',
    description: '60-second warp sprint. Solve as many puzzles as you can before the Anywhere Door closes.',
    durationSec: 60,
    lives: null,
    targetCount: null,
    timeBonusOnStreak: 0,
    badge: 'DOOR-60S',
    accent: '#0096E6'
  },
  survival: {
    id: 'survival',
    name: 'Survival',
    gadgetName: '4D Pocket Survival',
    description: '3 Dorayaki shields. Every wrong answer costs a shield; keep your streak alive indefinitely.',
    durationSec: null,
    lives: 3,
    targetCount: null,
    timeBonusOnStreak: 0,
    badge: '3-SHIELDS',
    accent: '#E63946'
  },
  perfect_10: {
    id: 'perfect_10',
    name: 'Perfect 10',
    gadgetName: 'Time Machine 10',
    description: 'Clear 10 consecutive quantum puzzles with maximum precision and speed.',
    durationSec: null,
    lives: null,
    targetCount: 10,
    timeBonusOnStreak: 0,
    badge: '10-STAGES',
    accent: '#FFD43B'
  },
  time_attack: {
    id: 'time_attack',
    name: 'Time Attack',
    gadgetName: 'Bamboo-Copter Blitz',
    description: '45s initial flight fuel. Every 3-streak adds +4s Time-Kerchief bonus seconds.',
    durationSec: 45,
    lives: null,
    targetCount: null,
    timeBonusOnStreak: 4,
    badge: 'BLITZ-+4S',
    accent: '#38BDF8'
  },
  practice: {
    id: 'practice',
    name: 'Practice',
    gadgetName: "Nobita's Study Desk",
    description: 'Zero-pressure training lab with unlimited time and instant telemetry feedback.',
    durationSec: null,
    lives: null,
    targetCount: null,
    timeBonusOnStreak: 0,
    badge: 'ZEN-LAB',
    accent: '#10B981'
  }
});

export const ARCADE_MODE_IDS = Object.freeze(Object.keys(ARCADE_MODES));

export const EDA_EVENTS = Object.freeze({
  PUZZLE_LOADED: 'puzzle:loaded',
  PUZZLE_ANSWERED: 'puzzle:answered',
  STREAK_UPDATED: 'streak:updated',
  GAME_STARTED: 'game:started',
  GAME_ENDED: 'game:ended',
  AUDIO_PLAY: 'audio:play',
  TELEMETRY_AUDIT: 'telemetry:audit',
  AUTH_CHANGED: 'auth:changed',
  DUEL_EVENT: 'duel:event',
  COUNTDOWN_TICK: 'countdown:tick'
});

export const GRADE_TIERS = Object.freeze([
  { grade: 'S', minScore: 1800, minAccuracy: 90, title: '22nd-Century Genius', color: '#FFD43B' },
  { grade: 'A', minScore: 1200, minAccuracy: 80, title: 'Master Gadgeteer', color: '#38BDF8' },
  { grade: 'B', minScore: 700, minAccuracy: 65, title: '4D Pocket Scholar', color: '#10B981' },
  { grade: 'C', minScore: 300, minAccuracy: 45, title: 'Time Cadet', color: '#F59E0B' },
  { grade: 'D', minScore: 0, minAccuracy: 0, title: "Nobita's Apprentice", color: '#F87171' }
]);

export const DORAEMON_TELEMETRY_LINES = Object.freeze([
  '4D Pocket scanners calibrated. Ready to decode!',
  'Dorayaki energy reserves at 100%. Stay sharp!',
  'Anywhere Door synced to Marc Conrad’s Banana Matrix.',
  'Time-Machine clock locked. Precision beats panic!',
  'Computer Pencil standing by — trust your mental math!'
]);
