import { Hono } from 'hono';
import {
  type AppVariables,
  getAuthUser,
  requireAuth,
} from '../../middlewares/auth.middleware.js';
import type { BackendDataStore } from '../../storage/types.js';

export function createUsersRoutes(deps: {
  store: BackendDataStore;
  jwtSecret?: string;
}) {
  const router = new Hono<{ Variables: AppVariables }>();

  router.use('*', requireAuth(deps.jwtSecret));

  router.get('/me', async (c) => {
    const authUser = getAuthUser(c);
    const user = await deps.store.findUserById(authUser.userId);
    if (!user) {
      return c.json(
        {
          ok: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'ไม่พบบัญชีผู้ใช้งาน',
          },
        },
        404,
      );
    }

    const profile = await deps.store.getProfileByUserId(user.id);
    return c.json({
      ok: true,
      data: {
        user: { id: user.id, email: user.email, createdAt: user.createdAt },
        profile,
      },
    });
  });

  /**
   * App Store Guideline 5.1.1(v) Account Deletion:
   * Atomically deletes the user and cascades deletion across all OAuth links,
   * refresh tokens, profile, custom exercises, workouts, sets, and food logs.
   */
  router.delete('/me', async (c) => {
    const authUser = getAuthUser(c);
    const deleted = await deps.store.deleteUserCascade(authUser.userId);
    if (!deleted) {
      return c.json(
        {
          ok: false,
          error: {
            code: 'USER_NOT_FOUND',
            message: 'ไม่พบบัญชีผู้ใช้งาน',
          },
        },
        404,
      );
    }

    return c.json({
      ok: true,
      deletedUserId: authUser.userId,
    });
  });

  return router;
}
