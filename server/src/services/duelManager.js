import crypto from 'node:crypto';
import { computePointsForCorrect } from '@doraemon-banana/shared';
import { fetchBananaPuzzle } from './bananaService.js';

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += chars[crypto.randomInt(0, chars.length)];
  }
  return out;
}

export function createDuelManager(hmacService, options = {}) {
  const rooms = new Map();
  const forfeitGraceMs = options.forfeitGraceMs ?? 2500;

  async function ensurePuzzleAt(room, index) {
    while (room.puzzles.length <= index) {
      const puzzle = await fetchBananaPuzzle();
      room.puzzles.push(puzzle);
    }
    return room.puzzles[index];
  }

  function buildPlayerPuzzlePayload(room, player) {
    const puzzle = room.puzzles[player.puzzleIndex];
    if (!puzzle) return null;
    const token = hmacService.signPuzzleSolution({
      puzzleId: `${puzzle.puzzleId}-u-${player.id}`,
      solution: puzzle.solution,
      mode: `duel:${room.id}`,
      source: puzzle.source
    });
    return {
      puzzleIndex: player.puzzleIndex,
      puzzleId: puzzle.puzzleId,
      questionImageUrl: puzzle.questionImageUrl,
      source: puzzle.source,
      token
    };
  }

  function serializeRoom(room, forUserId = null) {
    const players = Array.from(room.players.values()).map((p) => ({
      id: p.id,
      displayName: p.displayName,
      avatarType: p.avatarType,
      score: p.score,
      streak: p.streak,
      correctCount: p.correctCount,
      wrongCount: p.wrongCount,
      puzzleIndex: p.puzzleIndex,
      connected: p.streams.size > 0,
      isHost: p.id === room.hostId
    }));

    const remainingSec = room.endsAt
      ? Math.max(0, Math.ceil((room.endsAt - Date.now()) / 1000))
      : room.durationSec;

    return {
      id: room.id,
      hostId: room.hostId,
      durationSec: room.durationSec,
      remainingSec,
      status: room.status,
      winnerId: room.winnerId,
      finishReason: room.finishReason,
      players,
      myPuzzle: forUserId && room.players.has(forUserId) && room.status === 'active'
        ? room.players.get(forUserId).currentPayload
        : null
    };
  }

  function broadcast(room, eventName = 'state') {
    for (const player of room.players.values()) {
      const snapshot = serializeRoom(room, player.id);
      const data = `event: ${eventName}\ndata: ${JSON.stringify(snapshot)}\n\n`;
      for (const res of player.streams) {
        try {
          res.write(data);
        } catch {
          player.streams.delete(res);
        }
      }
    }
  }

  function finishRoom(room, { winnerId = null, reason = 'time_up' } = {}) {
    if (room.status === 'finished') return;
    room.status = 'finished';
    room.finishReason = reason;
    if (room.timer) {
      clearInterval(room.timer);
      room.timer = null;
    }
    for (const p of room.players.values()) {
      if (p.forfeitTimer) {
        clearTimeout(p.forfeitTimer);
        p.forfeitTimer = null;
      }
    }

    if (winnerId) {
      room.winnerId = winnerId;
    } else {
      const list = Array.from(room.players.values());
      if (list.length === 2) {
        if (list[0].score > list[1].score) room.winnerId = list[0].id;
        else if (list[1].score > list[0].score) room.winnerId = list[1].id;
        else room.winnerId = 'draw';
      } else if (list.length === 1) {
        room.winnerId = list[0].id;
      }
    }

    broadcast(room, 'state');
  }

  function createRoom({ hostUser, durationSec = 180 }) {
    let id = generateRoomCode();
    while (rooms.has(id)) {
      id = generateRoomCode();
    }

    const room = {
      id,
      hostId: hostUser.id,
      durationSec,
      status: 'waiting', // waiting | active | finished
      createdAt: Date.now(),
      endsAt: null,
      winnerId: null,
      finishReason: null,
      timer: null,
      puzzles: [],
      players: new Map()
    };

    room.players.set(hostUser.id, {
      id: hostUser.id,
      displayName: hostUser.displayName,
      avatarType: hostUser.avatarType,
      score: 0,
      streak: 0,
      correctCount: 0,
      wrongCount: 0,
      puzzleIndex: 0,
      currentPayload: null,
      streams: new Set(),
      forfeitTimer: null
    });

    rooms.set(id, room);
    return serializeRoom(room, hostUser.id);
  }

  function getRoom(roomId) {
    return rooms.get(String(roomId).toUpperCase()) || null;
  }

  function joinRoom({ roomId, user }) {
    const room = getRoom(roomId);
    if (!room) {
      const err = new Error('Duel room not found.');
      err.status = 404;
      throw err;
    }

    if (room.players.has(user.id)) {
      return serializeRoom(room, user.id);
    }

    if (room.players.size >= 2) {
      const err = new Error('This 1v1 Duel room is already full.');
      err.status = 409;
      throw err;
    }

    if (room.status === 'finished') {
      const err = new Error('This duel has already finished.');
      err.status = 410;
      throw err;
    }

    room.players.set(user.id, {
      id: user.id,
      displayName: user.displayName,
      avatarType: user.avatarType,
      score: 0,
      streak: 0,
      correctCount: 0,
      wrongCount: 0,
      puzzleIndex: 0,
      currentPayload: null,
      streams: new Set(),
      forfeitTimer: null
    });

    broadcast(room, 'state');
    return serializeRoom(room, user.id);
  }

  async function startRoom({ roomId, userId }) {
    const room = getRoom(roomId);
    if (!room) {
      const err = new Error('Duel room not found.');
      err.status = 404;
      throw err;
    }
    if (room.hostId !== userId) {
      const err = new Error('Only the room host can start the duel.');
      err.status = 403;
      throw err;
    }
    if (room.players.size < 2) {
      const err = new Error('Waiting for a second challenger to join before starting.');
      err.status = 400;
      throw err;
    }
    if (room.status !== 'waiting') {
      return serializeRoom(room, userId);
    }

    await ensurePuzzleAt(room, 0);
    room.status = 'active';
    room.endsAt = Date.now() + room.durationSec * 1000;

    for (const player of room.players.values()) {
      player.puzzleIndex = 0;
      player.currentPayload = buildPlayerPuzzlePayload(room, player);
    }

    room.timer = setInterval(() => {
      if (Date.now() >= room.endsAt) {
        finishRoom(room, { reason: 'time_up' });
      } else {
        broadcast(room, 'tick');
      }
    }, 1000);

    broadcast(room, 'state');
    return serializeRoom(room, userId);
  }

  async function submitAnswer({ roomId, userId, token, answer, responseMs }) {
    const room = getRoom(roomId);
    if (!room) {
      const err = new Error('Duel room not found.');
      err.status = 404;
      throw err;
    }
    if (room.status !== 'active') {
      const err = new Error('Duel is not currently active.');
      err.status = 400;
      throw err;
    }

    const player = room.players.get(userId);
    if (!player) {
      const err = new Error('You are not a participant in this room.');
      err.status = 403;
      throw err;
    }

    const verification = hmacService.verifyPuzzleToken(token, { consume: true });
    if (!verification.valid) {
      const err = new Error(verification.error);
      err.status = 400;
      throw err;
    }

    const correct = Number(answer) === Number(verification.payload.solution);
    let pointsEarned = 0;

    if (correct) {
      player.streak += 1;
      player.correctCount += 1;
      pointsEarned = computePointsForCorrect(player.streak, responseMs);
      player.score += pointsEarned;
    } else {
      player.streak = 0;
      player.wrongCount += 1;
    }

    player.puzzleIndex += 1;
    await ensurePuzzleAt(room, player.puzzleIndex);
    player.currentPayload = buildPlayerPuzzlePayload(room, player);

    broadcast(room, 'state');

    return {
      correct,
      correctAnswer: verification.payload.solution,
      pointsEarned,
      room: serializeRoom(room, userId)
    };
  }

  function subscribeStream({ roomId, user, res }) {
    const room = getRoom(roomId);
    if (!room) {
      return null;
    }
    const player = room.players.get(user.id);
    if (!player) {
      return null;
    }

    if (player.forfeitTimer) {
      clearTimeout(player.forfeitTimer);
      player.forfeitTimer = null;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    player.streams.add(res);
    broadcast(room, 'state');

    const heartbeat = setInterval(() => {
      try {
        res.write(': heartbeat\n\n');
      } catch {
        clearInterval(heartbeat);
      }
    }, 15000);

    return () => {
      clearInterval(heartbeat);
      player.streams.delete(res);

      if (room.status === 'active' && player.streams.size === 0) {
        player.forfeitTimer = setTimeout(() => {
          if (room.status === 'active' && player.streams.size === 0) {
            const opponent = Array.from(room.players.values()).find((p) => p.id !== player.id);
            finishRoom(room, {
              winnerId: opponent ? opponent.id : null,
              reason: 'forfeit'
            });
          }
        }, forfeitGraceMs);
      } else {
        broadcast(room, 'state');
      }
    };
  }

  function shutdown() {
    for (const room of rooms.values()) {
      if (room.timer) clearInterval(room.timer);
      for (const p of room.players.values()) {
        if (p.forfeitTimer) clearTimeout(p.forfeitTimer);
      }
    }
    rooms.clear();
  }

  return {
    createRoom,
    getRoom,
    joinRoom,
    startRoom,
    submitAnswer,
    subscribeStream,
    serializeRoom,
    shutdown
  };
}
