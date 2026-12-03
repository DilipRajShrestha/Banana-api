import { Router } from 'express';
import { calculateGrade, validateArcadeMode } from '@doraemon-banana/shared';

export function createLeaderboardRouter({ db, requireAuth }) {
  const router = Router();

  router.get('/leaderboard', async (req, res, next) => {
    try {
      const mode = typeof req.query.mode === 'string' ? req.query.mode : 'all';
      const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));

      let rows;
      if (mode !== 'all' && validateArcadeMode(mode)) {
        rows = await db.all(
          `SELECT id, player_name, mode, score, correct_count, wrong_count, best_streak, accuracy, grade, avg_response_ms, created_at
           FROM scores
           WHERE mode = ?
           ORDER BY score DESC, accuracy DESC, created_at ASC
           LIMIT ?`,
          [mode, limit]
        );
      } else {
        rows = await db.all(
          `SELECT id, player_name, mode, score, correct_count, wrong_count, best_streak, accuracy, grade, avg_response_ms, created_at
           FROM scores
           ORDER BY score DESC, accuracy DESC, created_at ASC
           LIMIT ?`,
          [limit]
        );
      }

      return res.json({ scores: rows });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/scores', requireAuth, async (req, res, next) => {
    try {
      const mode = typeof req.body?.mode === 'string' && validateArcadeMode(req.body.mode)
        ? req.body.mode
        : 'speed_rush';
      const score = Math.max(0, Math.round(Number(req.body?.score || 0)));
      const correctCount = Math.max(0, Math.round(Number(req.body?.correctCount || 0)));
      const wrongCount = Math.max(0, Math.round(Number(req.body?.wrongCount || 0)));
      const bestStreak = Math.max(0, Math.round(Number(req.body?.bestStreak || 0)));
      const avgResponseMs = Math.max(0, Math.round(Number(req.body?.avgResponseMs || 0)));

      const totalAttempts = correctCount + wrongCount;
      const accuracy = totalAttempts > 0 ? Math.round((correctCount / totalAttempts) * 100) : 0;
      const gradeTier = calculateGrade(score, accuracy);

      const result = await db.run(
        `INSERT INTO scores (user_id, player_name, mode, score, correct_count, wrong_count, best_streak, accuracy, grade, avg_response_ms)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.user.id,
          req.user.displayName,
          mode,
          score,
          correctCount,
          wrongCount,
          bestStreak,
          accuracy,
          gradeTier.grade,
          avgResponseMs
        ]
      );

      const saved = await db.get('SELECT * FROM scores WHERE id = ?', [result.lastID]);
      return res.status(201).json({ score: saved, gradeTier });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/telemetry', async (req, res, next) => {
    try {
      const eventType = typeof req.body?.eventType === 'string'
        ? req.body.eventType.slice(0, 64)
        : 'eda:client_event';
      const payloadJson = JSON.stringify(req.body?.payload || {}).slice(0, 1024);

      await db.run(
        'INSERT INTO telemetry_logs (user_id, event_type, payload_json) VALUES (?, ?, ?)',
        [req.user?.id || null, eventType, payloadJson]
      );
      return res.status(202).json({ recorded: true });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
