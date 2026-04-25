import { db, musclesTable } from "@workspace/db";
import { MUSCLE_SEED } from "./muscles";

let seedPromise: Promise<void> | null = null;

export function ensureSeed(): Promise<void> {
  if (!seedPromise) {
    seedPromise = doSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function doSeed(): Promise<void> {
  // Only seed the muscle catalog — exercises and PRs are user-generated.
  for (const m of MUSCLE_SEED) {
    await db
      .insert(musclesTable)
      .values(m)
      .onConflictDoUpdate({
        target: musclesTable.id,
        set: { name: m.name, group: m.group, side: m.side },
      });
  }
}
