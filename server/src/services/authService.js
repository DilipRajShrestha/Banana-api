import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { ROLES } from '@doraemon-banana/shared';
import { config } from '../config.js';

export const AUTH_COOKIE_NAME = 'doraemon_jwt';
const SALT_ROUNDS = 10;

export function sanitizeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email || null,
    displayName: row.display_name,
    avatarType: row.avatar_type,
    role: row.role,
    isGuest: row.avatar_type === 'guest',
    createdAt: row.created_at
  };
}

export function createAuthService(db, options = {}) {
  const jwtSecret = options.jwtSecret || config.jwtSecret;
  const googleClientId = options.googleClientId ?? config.googleClientId;
  const googleClient = googleClientId ? new OAuth2Client(googleClientId) : null;

  function signJwt(user) {
    return jwt.sign(
      {
        sub: user.id,
        role: user.role,
        displayName: user.display_name,
        avatarType: user.avatar_type
      },
      jwtSecret,
      { expiresIn: '7d' }
    );
  }

  function verifyJwt(token) {
    return jwt.verify(token, jwtSecret);
  }

  function issueAuthCookie(res, token) {
    res.cookie(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.nodeEnv === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/'
    });
  }

  function clearAuthCookie(res) {
    res.clearCookie(AUTH_COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.nodeEnv === 'production',
      path: '/'
    });
  }

  async function registerUser({ email, password, displayName }) {
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await db.get('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
    if (existing) {
      const err = new Error('An account with this email already exists.');
      err.status = 409;
      throw err;
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const id = crypto.randomUUID();
    await db.run(
      `INSERT INTO users (id, email, password_hash, display_name, avatar_type, role)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, normalizedEmail, passwordHash, displayName.trim(), 'doraemon', ROLES.PLAYER]
    );

    const user = await db.get('SELECT * FROM users WHERE id = ?', [id]);
    return { user: sanitizeUser(user), token: signJwt(user) };
  }

  async function loginUser({ email, password }) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await db.get('SELECT * FROM users WHERE email = ?', [normalizedEmail]);
    if (!user || !user.password_hash) {
      const err = new Error('Invalid email or password.');
      err.status = 401;
      throw err;
    }

    const matches = await bcrypt.compare(password, user.password_hash);
    if (!matches) {
      const err = new Error('Invalid email or password.');
      err.status = 401;
      throw err;
    }

    return { user: sanitizeUser(user), token: signJwt(user) };
  }

  async function loginWithGoogle(credential) {
    if (!googleClient || !googleClientId) {
      const err = new Error('Google Sign-In is not configured on the server (GOOGLE_CLIENT_ID missing).');
      err.status = 503;
      throw err;
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: googleClientId
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.sub || !payload.email) {
      const err = new Error('Invalid Google identity token.');
      err.status = 401;
      throw err;
    }

    const googleSub = payload.sub;
    const email = payload.email.toLowerCase();
    const displayName = payload.name || email.split('@')[0];

    let user = await db.get('SELECT * FROM users WHERE google_sub = ? OR email = ?', [googleSub, email]);
    if (!user) {
      const id = crypto.randomUUID();
      await db.run(
        `INSERT INTO users (id, email, display_name, avatar_type, google_sub, role)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [id, email, displayName, 'google', googleSub, ROLES.PLAYER]
      );
      user = await db.get('SELECT * FROM users WHERE id = ?', [id]);
    } else if (!user.google_sub) {
      await db.run('UPDATE users SET google_sub = ? WHERE id = ?', [googleSub, user.id]);
      user = await db.get('SELECT * FROM users WHERE id = ?', [user.id]);
    }

    return { user: sanitizeUser(user), token: signJwt(user) };
  }

  async function createGuestSession(customName) {
    const guestToken = crypto.randomBytes(24).toString('hex');
    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const cleanCustom = typeof customName === 'string' ? customName.trim().slice(0, 24) : '';
    const displayName = cleanCustom || `Gadgeteer-${suffix}`;
    const id = crypto.randomUUID();

    await db.run(
      `INSERT INTO users (id, display_name, avatar_type, role, guest_token)
       VALUES (?, ?, ?, ?, ?)`,
      [id, displayName, 'guest', ROLES.PLAYER, guestToken]
    );

    const user = await db.get('SELECT * FROM users WHERE id = ?', [id]);
    return { user: sanitizeUser(user), token: signJwt(user), guestToken };
  }

  async function getUserById(id) {
    const user = await db.get('SELECT * FROM users WHERE id = ?', [id]);
    return sanitizeUser(user);
  }

  return {
    signJwt,
    verifyJwt,
    issueAuthCookie,
    clearAuthCookie,
    registerUser,
    loginUser,
    loginWithGoogle,
    createGuestSession,
    getUserById
  };
}
