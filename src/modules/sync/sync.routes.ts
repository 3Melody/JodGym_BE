import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import {
  syncBatchPayloadSchema,
  syncPullQuerySchema,
} from '../../contracts/sync.contract.js';
import {
  type AppVariables,
  getAuthUser,
  requireAuth,
} from '../../middlewares/auth.middleware.js';
import type { BackendDataStore } from '../../storage/types.js';

export function createSyncRoutes(deps: {
  store: BackendDataStore;
  jwtSecret?: string;
}) {
  const router = new Hono<{ Variables: AppVariables }>();

  router.use('*', requireAuth(deps.jwtSecret));

  /**
   * Single-Roundtrip Topological LWW Batch Push
   */
  router.post('/push', zValidator('json', syncBatchPayloadSchema), async (c) => {
    const authUser = getAuthUser(c);
    const batch = c.req.valid('json');

    try {
      const applied = await deps.store.pushSyncBatch(authUser.userId, batch);
      return c.json({
        ok: true,
        applied,
        serverTime: new Date().toISOString(),
      });
    } catch (err) {
      return c.json(
        {
          ok: false,
          error: {
            code: 'SYNC_PUSH_REJECTED',
            message:
              err instanceof Error ? err.message : 'Failed to apply sync batch',
          },
        },
        400,
      );
    }
  });

  /**
   * Single-Roundtrip REPEATABLE READ Delta Pull
   */
  router.get('/pull', zValidator('query', syncPullQuerySchema), async (c) => {
    const authUser = getAuthUser(c);
    const { after_seq, limit } = c.req.valid('query');

    const delta = await deps.store.pullSyncDelta(authUser.userId, after_seq, limit);
    return c.json({
      ok: true,
      changes: delta.changes,
      nextSeq: delta.nextSeq,
      hasMore: delta.hasMore,
      serverTime: new Date().toISOString(),
    });
  });

  return router;
}
