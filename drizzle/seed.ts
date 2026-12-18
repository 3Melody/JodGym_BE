import { sql } from 'drizzle-orm';
import { createDbConnection } from '../src/db/client';
import { exercises } from '../src/db/schema';
import { SYSTEM_EXERCISES_SEED } from './seed-data';

async function runSeed(): Promise<void> {
  const { db, queryClient } = createDbConnection();

  try {
    console.info(`[seed] Upserting ${SYSTEM_EXERCISES_SEED.length} system exercises...`);

    await db
      .insert(exercises)
      .values(
        SYSTEM_EXERCISES_SEED.map((item) => ({
          id: item.id,
          userId: null,
          isSystem: true,
          name: item.name,
          nameTh: item.nameTh,
          muscleGroup: item.muscleGroup,
          equipmentType: item.equipmentType,
          notes: item.notes,
        })),
      )
      .onConflictDoUpdate({
        target: exercises.id,
        set: {
          name: sql`EXCLUDED.name`,
          nameTh: sql`EXCLUDED.name_th`,
          muscleGroup: sql`EXCLUDED.muscle_group`,
          equipmentType: sql`EXCLUDED.equipment_type`,
          notes: sql`EXCLUDED.notes`,
          updatedAt: sql`NOW()`,
        },
      });

    console.info('[seed] System exercises seeded successfully.');
  } finally {
    await queryClient.end();
  }
}

if (import.meta.main) {
  runSeed().catch((err) => {
    console.error('[seed] Failed to seed system exercises:', err);
    process.exit(1);
  });
}
