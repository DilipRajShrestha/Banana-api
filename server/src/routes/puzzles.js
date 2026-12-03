import { Router } from 'express';
import {
  computePointsForCorrect,
  validateAnswerSubmission,
  validateArcadeMode
} from '@doraemon-banana/shared';
import { fetchBananaPuzzle } from '../services/bananaService.js';

export function createPuzzlesRouter({ hmacService, db }) {
  const router = Router();

  router.get('/next', async (req, res, next) => {
    try {
      const requestedMode = typeof req.query.mode === 'string' ? req.query.mode : 'speed_rush';
      const mode = validateArcadeMode(requestedMode) ? requestedMode : 'speed_rush';
      const forceFallback = req.query.fallback === 'true';

      const puzzle = await fetchBananaPuzzle({ forceFallback });
      const token = hmacService.signPuzzleSolution({
        puzzleId: puzzle.puzzleId,
        solution: puzzle.solution,
        mode,
        source: puzzle.source
      });

      return res.json({
        puzzleId: puzzle.puzzleId,
        questionImageUrl: puzzle.questionImageUrl,
        source: puzzle.source,
        fallbackReason: puzzle.fallbackReason || null,
        token
      });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/hint', (req, res) => {
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const verification = hmacService.verifyPuzzleToken(token, { consume: false });
    if (!verification.valid) {
      return res.status(400).json({ error: verification.error });
    }

    const sol = verification.payload.solution;
    const isEven = sol % 2 === 0;
    const isLow = sol <= 4;
    const parityLabel = isEven ? 'EVEN' : 'ODD';
    const rangeLabel = isLow ? '0–4' : '5–9';

    // Narrow to digits matching both parity and half-range (2 to 3 candidates)
    const candidates = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter(
      (d) => (d % 2 === 0) === isEven && (d <= 4) === isLow
    );

    return res.json({
      parity: parityLabel,
      rangeLabel,
      candidates,
      hintText: `✏️ Computer Pencil: Digit is ${parityLabel} in ${rangeLabel} → Try ${candidates.join(', ')}`
    });
  });

  router.post('/verify', async (req, res, next) => {
    try {
      const check = validateAnswerSubmission(req.body);
      if (!check.valid) {
        return res.status(400).json({ error: check.errors[0], errors: check.errors });
      }

      const verification = hmacService.verifyPuzzleToken(check.data.token, { consume: true });
      if (!verification.valid) {
        return res.status(400).json({ error: verification.error });
      }

      const { payload } = verification;
      const correct = check.data.answer === payload.solution;
      const streak = Math.max(0, Number(req.body?.streak || 0));
      const nextStreak = correct ? streak + 1 : 0;
      const pointsEarned = correct
        ? computePointsForCorrect(nextStreak, check.data.responseMs)
        : 0;

      if (req.user) {
        await db.run(
          'INSERT INTO telemetry_logs (user_id, event_type, payload_json) VALUES (?, ?, ?)',
          [
            req.user.id,
            'puzzle:verified',
            JSON.stringify({
              puzzleId: payload.puzzleId,
              mode: payload.mode,
              source: payload.source,
              correct,
              responseMs: check.data.responseMs
            })
          ]
        );
      }

      return res.json({
        correct,
        correctAnswer: payload.solution,
        pointsEarned,
        nextStreak,
        source: payload.source
      });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
