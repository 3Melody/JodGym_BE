import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import {
  publicPresetsQuerySchema,
  uuidSchema,
} from '../../contracts/sync.contract.js';
import type { BackendDataStore } from '../../storage/types.js';

export function createPresetsRoutes(deps: { store: BackendDataStore }) {
  const router = new Hono();

  /**
   * Public Community & Coach Workout Presets Explorer
   * Accessible with or without authentication so athletes can browse routines immediately.
   */
  router.get('/public', zValidator('query', publicPresetsQuerySchema), async (c) => {
    const query = c.req.valid('query');
    const items = await deps.store.listPublicPresets(query);
    return c.json({
      ok: true,
      count: items.length,
      data: items,
    });
  });

  /**
   * Records when an athlete adopts/copies or starts a public preset.
   */
  router.post('/:id/clone', async (c) => {
    const parsedId = uuidSchema.safeParse(c.req.param('id'));
    if (!parsedId.success) {
      return c.json(
        {
          ok: false,
          error: { code: 'INVALID_ID', message: 'รหัสตารางซ้อมไม่ถูกต้อง' },
        },
        400,
      );
    }

    const nextCount = await deps.store.incrementPresetCloneCount(parsedId.data);
    return c.json({
      ok: true,
      cloneCount: nextCount ?? 0,
    });
  });

  return router;
}
