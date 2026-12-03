import { Router } from 'express';
import { ROLES } from '@doraemon-banana/shared';

export function createAdminRouter({ db, requireRole }) {
  const router = Router();
  const onlyAdmin = requireRole(ROLES.ADMIN);

  router.get('/overview', onlyAdmin, async (_req, res, next) => {
    try {
      const [userStats, scoreStats, users, telemetry] = await Promise.all([
        db.get('SELECT COUNT(*) AS count FROM users'),
        db.get('SELECT COUNT(*) AS count, COALESCE(MAX(score), 0) AS topScore FROM scores'),
        db.all(
          'SELECT id, email, display_name, avatar_type, role, created_at FROM users ORDER BY created_at DESC LIMIT 30'
        ),
        db.all(
          'SELECT id, user_id, event_type, payload_json, created_at FROM telemetry_logs ORDER BY id DESC LIMIT 30'
        )
      ]);

      return res.json({
        stats: {
          totalUsers: userStats?.count || 0,
          totalMatches: scoreStats?.count || 0,
          topScore: scoreStats?.topScore || 0
        },
        users,
        telemetry
      });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/users/:id/role', onlyAdmin, async (req, res, next) => {
    try {
      const role = req.body?.role;
      if (role !== ROLES.ADMIN && role !== ROLES.PLAYER) {
        return res.status(400).json({ error: 'Invalid role specified.' });
      }
      await db.run('UPDATE users SET role = ? WHERE id = ?', [role, req.params.id]);
      const updated = await db.get(
        'SELECT id, email, display_name, avatar_type, role, created_at FROM users WHERE id = ?',
        [req.params.id]
      );
      if (!updated) {
        return res.status(404).json({ error: 'User not found.' });
      }
      return res.json({ user: updated });
    } catch (err) {
      return next(err);
    }
  });

  router.delete('/scores/:id', onlyAdmin, async (req, res, next) => {
    try {
      const result = await db.run('DELETE FROM scores WHERE id = ?', [req.params.id]);
      if (result.changes === 0) {
        return res.status(404).json({ error: 'Score entry not found.' });
      }
      return res.json({ deleted: true });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
