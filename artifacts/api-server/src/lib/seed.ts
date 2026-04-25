import { randomUUID } from "node:crypto";
import { sql } from "drizzle-orm";
import { db, musclesTable, exercisesTable, prsTable } from "@workspace/db";
import { MUSCLE_SEED } from "./muscles";
import { logger } from "./logger";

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
  // Always upsert muscle catalog so the SVG ids stay in sync with the schema.
  for (const m of MUSCLE_SEED) {
    await db
      .insert(musclesTable)
      .values(m)
      .onConflictDoUpdate({
        target: musclesTable.id,
        set: { name: m.name, group: m.group, side: m.side },
      });
  }

  const existingExercises = await db.execute<{ count: string }>(
    sql`SELECT COUNT(*)::text AS count FROM ${exercisesTable}`,
  );
  if (Number(existingExercises.rows[0]?.count ?? 0) > 0) {
    return;
  }

  logger.info("Seeding initial exercises and PRs");

  const seed: Array<{
    muscleId: string;
    name: string;
    prs: Array<{ weight: number; reps: number; unit: "kg" | "lb"; daysAgo: number; notes?: string }>;
  }> = [
    {
      muscleId: "chest",
      name: "Bench Press",
      prs: [
        { weight: 225, reps: 5, unit: "lb", daysAgo: 60 },
        { weight: 245, reps: 3, unit: "lb", daysAgo: 21, notes: "Felt strong, paused reps" },
        { weight: 255, reps: 1, unit: "lb", daysAgo: 4, notes: "New 1RM" },
      ],
    },
    {
      muscleId: "chest",
      name: "Incline Dumbbell Press",
      prs: [
        { weight: 80, reps: 8, unit: "lb", daysAgo: 17 },
        { weight: 90, reps: 6, unit: "lb", daysAgo: 2 },
      ],
    },
    {
      muscleId: "quads",
      name: "Back Squat",
      prs: [
        { weight: 315, reps: 5, unit: "lb", daysAgo: 40 },
        { weight: 365, reps: 1, unit: "lb", daysAgo: 8, notes: "Belt + sleeves" },
      ],
    },
    {
      muscleId: "hamstrings",
      name: "Romanian Deadlift",
      prs: [
        { weight: 275, reps: 8, unit: "lb", daysAgo: 12 },
      ],
    },
    {
      muscleId: "lats",
      name: "Weighted Pull-up",
      prs: [
        { weight: 45, reps: 5, unit: "lb", daysAgo: 30 },
        { weight: 70, reps: 3, unit: "lb", daysAgo: 5 },
      ],
    },
    {
      muscleId: "shoulders",
      name: "Overhead Press",
      prs: [
        { weight: 135, reps: 5, unit: "lb", daysAgo: 25 },
        { weight: 155, reps: 1, unit: "lb", daysAgo: 1 },
      ],
    },
    {
      muscleId: "biceps",
      name: "Barbell Curl",
      prs: [
        { weight: 95, reps: 8, unit: "lb", daysAgo: 14 },
        { weight: 115, reps: 5, unit: "lb", daysAgo: 3 },
      ],
    },
    {
      muscleId: "triceps",
      name: "Close-Grip Bench",
      prs: [
        { weight: 185, reps: 6, unit: "lb", daysAgo: 9 },
      ],
    },
    {
      muscleId: "abs",
      name: "Hanging Leg Raise",
      prs: [
        { weight: 0, reps: 15, unit: "lb", daysAgo: 6, notes: "Strict form" },
      ],
    },
    {
      muscleId: "glutes",
      name: "Hip Thrust",
      prs: [
        { weight: 405, reps: 8, unit: "lb", daysAgo: 18 },
      ],
    },
    {
      muscleId: "calves",
      name: "Standing Calf Raise",
      prs: [
        { weight: 225, reps: 12, unit: "lb", daysAgo: 11 },
      ],
    },
  ];

  const now = Date.now();
  for (const ex of seed) {
    const exerciseId = randomUUID();
    await db.insert(exercisesTable).values({
      id: exerciseId,
      name: ex.name,
      muscleId: ex.muscleId,
    });
    for (const pr of ex.prs) {
      await db.insert(prsTable).values({
        id: randomUUID(),
        exerciseId,
        weight: String(pr.weight),
        reps: pr.reps,
        unit: pr.unit,
        notes: pr.notes ?? null,
        performedAt: new Date(now - pr.daysAgo * 24 * 60 * 60 * 1000),
      });
    }
  }
}
