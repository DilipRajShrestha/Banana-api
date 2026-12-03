import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createDatabase } from '../src/db/database.js';
import { createApp } from '../src/app.js';
import { generateProceduralDoraemonSvgPuzzle } from '../src/services/bananaService.js';

async function startTestServer() {
  const db = createDatabase(':memory:');
  await db.init();
  const { app, hmacService, duelManager } = createApp({
    db,
    options: {
      enableRateLimit: false,
      forfeitGraceMs: 120
    }
  });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  return {
    baseUrl,
    db,
    hmacService,
    duelManager,
    close: async () => {
      duelManager.shutdown();
      await new Promise((resolve) => server.close(resolve));
      await db.close();
    }
  };
}

function extractCookie(res) {
  const raw = res.headers.get('set-cookie');
  if (!raw) return '';
  return raw.split(';')[0];
}

test('Procedural SVG fallback generates valid base64 SVG with 0-9 solution', () => {
  const p = generateProceduralDoraemonSvgPuzzle();
  assert.ok(p.questionImageUrl.startsWith('data:image/svg+xml;base64,'));
  assert.equal(p.source, 'procedural-svg-fallback');
  assert.ok(Number.isInteger(p.solution) && p.solution >= 0 && p.solution <= 9);
});

test('HMAC puzzle sealing prevents tampering & replay attacks', async () => {
  const ctx = await startTestServer();
  try {
    const res = await fetch(`${ctx.baseUrl}/api/puzzles/next?fallback=true&mode=speed_rush`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.token);
    assert.equal(data.solution, undefined);
    assert.equal(data.source, 'procedural-svg-fallback');

    // Tampered token fails
    const tampered = `${data.token.slice(0, -4)}0000`;
    const badRes = await fetch(`${ctx.baseUrl}/api/puzzles/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: tampered, answer: 1, responseMs: 900 })
    });
    assert.equal(badRes.status, 400);

    // Valid token hint returns narrowed candidates containing the solution without consuming token
    const decoded = ctx.hmacService.verifyPuzzleToken(data.token, { consume: false });
    assert.equal(decoded.valid, true);
    const hintRes = await fetch(`${ctx.baseUrl}/api/puzzles/hint`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: data.token })
    });
    assert.equal(hintRes.status, 200);
    const hintData = await hintRes.json();
    assert.ok(Array.isArray(hintData.candidates));
    assert.ok(hintData.candidates.includes(decoded.payload.solution));

    // Valid token verifies once
    const okRes = await fetch(`${ctx.baseUrl}/api/puzzles/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: data.token, answer: decoded.payload.solution, responseMs: 1200 })
    });
    assert.equal(okRes.status, 200);
    const verified = await okRes.json();
    assert.equal(verified.correct, true);
    assert.ok(verified.pointsEarned >= 100);

    // Replay attack fails
    const replayRes = await fetch(`${ctx.baseUrl}/api/puzzles/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: data.token, answer: decoded.payload.solution, responseMs: 1200 })
    });
    assert.equal(replayRes.status, 400);
  } finally {
    await ctx.close();
  }
});

test('Auth, HttpOnly JWT cookie, Guest identity, and RBAC enforcement work end-to-end', async () => {
  const ctx = await startTestServer();
  try {
    // Register player
    const regRes = await fetch(`${ctx.baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'nobita@doraemon.jp',
        password: 'password123',
        displayName: 'Nobita Nobi'
      })
    });
    assert.equal(regRes.status, 201);
    const playerCookie = extractCookie(regRes);
    assert.ok(playerCookie.startsWith('doraemon_jwt='));

    // Player cannot access admin RBAC endpoint
    const forbiddenRes = await fetch(`${ctx.baseUrl}/api/admin/overview`, {
      headers: { Cookie: playerCookie }
    });
    assert.equal(forbiddenRes.status, 403);

    // Guest creation works
    const guestRes = await fetch(`${ctx.baseUrl}/api/auth/guest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Shizuka-Guest' })
    });
    assert.equal(guestRes.status, 201);
    const guestBody = await guestRes.json();
    assert.equal(guestBody.user.isGuest, true);

    // Seeded admin logs in and accesses RBAC overview
    const adminLogin = await fetch(`${ctx.baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@doraemon.future',
        password: 'Doraemon22nd!'
      })
    });
    assert.equal(adminLogin.status, 200);
    const adminCookie = extractCookie(adminLogin);

    const adminOverview = await fetch(`${ctx.baseUrl}/api/admin/overview`, {
      headers: { Cookie: adminCookie }
    });
    assert.equal(adminOverview.status, 200);
    const overviewData = await adminOverview.json();
    assert.ok(overviewData.stats.totalUsers >= 3);
  } finally {
    await ctx.close();
  }
});

test('1v1 Multiplayer Duel lifecycle and SSE forfeit detection', async () => {
  const ctx = await startTestServer();
  try {
    const p1Res = await fetch(`${ctx.baseUrl}/api/auth/guest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Doraemon-P1' })
    });
    const p1Cookie = extractCookie(p1Res);
    const p1User = (await p1Res.json()).user;

    const p2Res = await fetch(`${ctx.baseUrl}/api/auth/guest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Dorami-P2' })
    });
    const p2Cookie = extractCookie(p2Res);

    // Create room
    const createRes = await fetch(`${ctx.baseUrl}/api/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: p1Cookie },
      body: JSON.stringify({ durationSec: 180 })
    });
    assert.equal(createRes.status, 201);
    const { room } = await createRes.json();
    assert.equal(room.players.length, 1);

    // P2 joins room
    const joinRes = await fetch(`${ctx.baseUrl}/api/rooms/${room.id}/join`, {
      method: 'POST',
      headers: { Cookie: p2Cookie }
    });
    assert.equal(joinRes.status, 200);

    // Open SSE streams for both players
    const ac1 = new AbortController();
    const ac2 = new AbortController();
    const s1 = await fetch(`${ctx.baseUrl}/api/rooms/${room.id}/stream`, {
      headers: { Cookie: p1Cookie },
      signal: ac1.signal
    });
    const s2 = await fetch(`${ctx.baseUrl}/api/rooms/${room.id}/stream`, {
      headers: { Cookie: p2Cookie },
      signal: ac2.signal
    });
    assert.equal(s1.status, 200);
    assert.equal(s2.status, 200);

    // Host starts match (uses fallback if offline)
    process.env.FORCE_SVG_FALLBACK = 'true';
    const startRes = await fetch(`${ctx.baseUrl}/api/rooms/${room.id}/start`, {
      method: 'POST',
      headers: { Cookie: p1Cookie }
    });
    assert.equal(startRes.status, 200);
    const started = await startRes.json();
    assert.equal(started.room.status, 'active');
    assert.ok(started.room.myPuzzle?.token);

    // P2 disconnects -> triggers auto-win forfeit for P1
    ac2.abort();
    await new Promise((r) => setTimeout(r, 250));

    const checkRes = await fetch(`${ctx.baseUrl}/api/rooms/${room.id}`, {
      headers: { Cookie: p1Cookie }
    });
    const finalState = await checkRes.json();
    assert.equal(finalState.room.status, 'finished');
    assert.equal(finalState.room.finishReason, 'forfeit');
    assert.equal(finalState.room.winnerId, p1User.id);

    ac1.abort();
  } finally {
    delete process.env.FORCE_SVG_FALLBACK;
    await ctx.close();
  }
});
