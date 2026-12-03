import { Router } from 'express';
import { validateLoginInput, validateRegisterInput } from '@doraemon-banana/shared';

export function createAuthRouter({ authService, db }) {
  const router = Router();

  router.get('/me', (req, res) => {
    return res.json({ user: req.user || null });
  });

  router.post('/register', async (req, res, next) => {
    try {
      const check = validateRegisterInput(req.body);
      if (!check.valid) {
        return res.status(400).json({ error: check.errors[0], errors: check.errors });
      }
      const { user, token } = await authService.registerUser(check.data);
      authService.issueAuthCookie(res, token);
      await db.run(
        'INSERT INTO telemetry_logs (user_id, event_type, payload_json) VALUES (?, ?, ?)',
        [user.id, 'auth:register', JSON.stringify({ avatarType: user.avatarType })]
      );
      return res.status(201).json({ user });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const check = validateLoginInput(req.body);
      if (!check.valid) {
        return res.status(400).json({ error: check.errors[0], errors: check.errors });
      }
      const { user, token } = await authService.loginUser(check.data);
      authService.issueAuthCookie(res, token);
      await db.run(
        'INSERT INTO telemetry_logs (user_id, event_type, payload_json) VALUES (?, ?, ?)',
        [user.id, 'auth:login', JSON.stringify({ role: user.role })]
      );
      return res.json({ user });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/google', async (req, res, next) => {
    try {
      const credential = typeof req.body?.credential === 'string' ? req.body.credential : '';
      if (!credential) {
        return res.status(400).json({ error: 'Missing Google ID token credential.' });
      }
      const { user, token } = await authService.loginWithGoogle(credential);
      authService.issueAuthCookie(res, token);
      await db.run(
        'INSERT INTO telemetry_logs (user_id, event_type, payload_json) VALUES (?, ?, ?)',
        [user.id, 'auth:google_oidc', JSON.stringify({ email: user.email })]
      );
      return res.json({ user });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/guest', async (req, res, next) => {
    try {
      const { user, token } = await authService.createGuestSession(req.body?.displayName);
      authService.issueAuthCookie(res, token);
      await db.run(
        'INSERT INTO telemetry_logs (user_id, event_type, payload_json) VALUES (?, ?, ?)',
        [user.id, 'auth:guest_created', JSON.stringify({ displayName: user.displayName })]
      );
      return res.status(201).json({ user });
    } catch (err) {
      return next(err);
    }
  });

  router.post('/logout', (req, res) => {
    authService.clearAuthCookie(res);
    return res.json({ ok: true });
  });

  return router;
}
