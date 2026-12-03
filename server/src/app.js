import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import { createHmacService } from './services/hmacService.js';
import { createAuthService } from './services/authService.js';
import { createAuthMiddleware } from './middleware/auth.js';
import { createDuelManager } from './services/duelManager.js';
import { createAuthRouter } from './routes/auth.js';
import { createPuzzlesRouter } from './routes/puzzles.js';
import { createRoomsRouter } from './routes/rooms.js';
import { createLeaderboardRouter } from './routes/leaderboard.js';
import { createAdminRouter } from './routes/admin.js';

export function createApp({ db, options = {} }) {
  const app = express();

  const hmacService = createHmacService(options.hmacSecret || config.hmacSecret);
  const authService = createAuthService(db, {
    jwtSecret: options.jwtSecret || config.jwtSecret,
    googleClientId: options.googleClientId ?? config.googleClientId
  });
  const { attachUser, requireAuth, requireRole } = createAuthMiddleware(authService);
  const duelManager = createDuelManager(hmacService, {
    forfeitGraceMs: options.forfeitGraceMs
  });

  app.use(
    helmet({
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
      contentSecurityPolicy: false
    })
  );
  app.use(
    cors({
      origin: options.clientOrigin || config.clientOrigin,
      credentials: true
    })
  );
  app.use(express.json({ limit: '256kb' }));
  app.use(cookieParser());

  if (options.enableRateLimit !== false) {
    const authLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 60,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Too many authentication requests. Please wait a moment.' }
    });
    const apiLimiter = rateLimit({
      windowMs: 60 * 1000,
      max: 240,
      standardHeaders: true,
      legacyHeaders: false
    });
    app.use('/api/auth', authLimiter);
    app.use('/api', apiLimiter);
  }

  app.use(attachUser);

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'doraemon-banana-server',
      theme: 'doraemon-22nd-century',
      googleOAuthEnabled: Boolean(options.googleClientId ?? config.googleClientId)
    });
  });

  app.use('/api/auth', createAuthRouter({ authService, db }));
  app.use('/api/puzzles', createPuzzlesRouter({ hmacService, db }));
  app.use('/api/rooms', createRoomsRouter({ duelManager, requireAuth }));
  app.use('/api', createLeaderboardRouter({ db, requireAuth }));
  app.use('/api/admin', createAdminRouter({ db, requireRole }));

  app.use((err, _req, res, _next) => {
    const status = err.status || 500;
    const message = status >= 500 ? 'Internal server error in 4D Pocket Engine.' : err.message;
    if (status >= 500) {
      console.error('[server-error]', err);
    }
    res.status(status).json({ error: message });
  });

  return { app, hmacService, authService, duelManager };
}
