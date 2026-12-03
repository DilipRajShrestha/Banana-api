import crypto from 'node:crypto';
import { config } from '../config.js';

const TOKEN_TTL_MS = 10 * 60 * 1000; // 10 minutes

export function createHmacService(secret = config.hmacSecret) {
  const consumedNonces = new Map();

  function pruneExpiredNonces() {
    const now = Date.now();
    for (const [nonce, expiresAt] of consumedNonces.entries()) {
      if (expiresAt <= now) {
        consumedNonces.delete(nonce);
      }
    }
  }

  function signPuzzleSolution({ puzzleId, solution, mode = 'arcade', source = 'banana-api' }) {
    const payload = {
      puzzleId,
      solution: Number(solution),
      mode,
      source,
      issuedAt: Date.now(),
      nonce: crypto.randomBytes(12).toString('hex')
    };
    const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const signature = crypto.createHmac('sha256', secret).update(payloadB64).digest('hex');
    return `${payloadB64}.${signature}`;
  }

  function verifyPuzzleToken(token, { consume = true } = {}) {
    if (typeof token !== 'string' || !token.includes('.')) {
      return { valid: false, error: 'Malformed puzzle token.' };
    }

    const parts = token.split('.');
    if (parts.length !== 2) {
      return { valid: false, error: 'Invalid token structure.' };
    }

    const [payloadB64, providedSig] = parts;
    const expectedSig = crypto.createHmac('sha256', secret).update(payloadB64).digest('hex');

    const providedBuf = Buffer.from(providedSig, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
      return { valid: false, error: 'Cryptographic signature verification failed.' };
    }

    let payload;
    try {
      payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    } catch {
      return { valid: false, error: 'Corrupted token payload.' };
    }

    if (Date.now() - payload.issuedAt > TOKEN_TTL_MS) {
      return { valid: false, error: 'Puzzle token has expired.' };
    }

    pruneExpiredNonces();
    if (consume) {
      if (consumedNonces.has(payload.nonce)) {
        return { valid: false, error: 'Puzzle token has already been redeemed.' };
      }
      consumedNonces.set(payload.nonce, payload.issuedAt + TOKEN_TTL_MS);
    }

    return { valid: true, payload };
  }

  return { signPuzzleSolution, verifyPuzzleToken };
}
