import { Router } from 'express';
import {
  validateAnswerSubmission,
  validateRoomCode,
  validateRoomConfig
} from '@doraemon-banana/shared';

export function createRoomsRouter({ duelManager, requireAuth }) {
  const router = Router();

  router.post('/', requireAuth, (req, res, next) => {
    try {
      const check = validateRoomConfig(req.body);
      if (!check.valid) {
        return res.status(400).json({ error: check.errors[0] });
      }
      const room = duelManager.createRoom({
        hostUser: req.user,
        durationSec: check.data.durationSec
      });
      return res.status(201).json({ room });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:id', requireAuth, (req, res) => {
    const codeCheck = validateRoomCode(req.params.id);
    if (!codeCheck.valid) {
      return res.status(400).json({ error: 'Invalid room code format.' });
    }
    const room = duelManager.getRoom(codeCheck.code);
    if (!room) {
      return res.status(404).json({ error: 'Duel room not found.' });
    }
    return res.json({ room: duelManager.serializeRoom(room, req.user.id) });
  });

  router.post('/:id/join', requireAuth, (req, res, next) => {
    try {
      const codeCheck = validateRoomCode(req.params.id);
      if (!codeCheck.valid) {
        return res.status(400).json({ error: 'Invalid room code format.' });
      }
      const room = duelManager.joinRoom({
        roomId: codeCheck.code,
        user: req.user
      });
      return res.json({ room });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/start', requireAuth, async (req, res, next) => {
    try {
      const codeCheck = validateRoomCode(req.params.id);
      if (!codeCheck.valid) {
        return res.status(400).json({ error: 'Invalid room code format.' });
      }
      const room = await duelManager.startRoom({
        roomId: codeCheck.code,
        userId: req.user.id
      });
      return res.json({ room });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/:id/answer', requireAuth, async (req, res, next) => {
    try {
      const codeCheck = validateRoomCode(req.params.id);
      if (!codeCheck.valid) {
        return res.status(400).json({ error: 'Invalid room code format.' });
      }
      const answerCheck = validateAnswerSubmission(req.body);
      if (!answerCheck.valid) {
        return res.status(400).json({ error: answerCheck.errors[0] });
      }
      const result = await duelManager.submitAnswer({
        roomId: codeCheck.code,
        userId: req.user.id,
        token: answerCheck.data.token,
        answer: answerCheck.data.answer,
        responseMs: answerCheck.data.responseMs
      });
      return res.json(result);
    } catch (err) {
      return next(err);
    }
  });

  router.get('/:id/stream', requireAuth, (req, res) => {
    const codeCheck = validateRoomCode(req.params.id);
    if (!codeCheck.valid) {
      return res.status(400).json({ error: 'Invalid room code format.' });
    }
    const cleanup = duelManager.subscribeStream({
      roomId: codeCheck.code,
      user: req.user,
      res
    });
    if (!cleanup) {
      return res.status(404).json({ error: 'Join the room before connecting to its SSE stream.' });
    }
    req.on('close', cleanup);
    return undefined;
  });

  return router;
}
