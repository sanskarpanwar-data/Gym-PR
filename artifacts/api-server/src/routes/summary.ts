import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { db, exercisesTable, musclesTable, prsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/summary", async (_req, res) => {
  const totals = await db.execute<{
    total_prs: string | number;
    total_exercises: string | number;
    muscles_trained: string | number;
    [key: string]: unknown;
  }>(sql`
    SELECT
      (SELECT COUNT(*) FROM ${prsTable})::int AS total_prs,
      (SELECT COUNT(*) FROM ${exercisesTable})::int AS total_exercises,
      (SELECT COUNT(DISTINCT e.muscle_id)
       FROM ${prsTable} p JOIN ${exercisesTable} e ON e.id = p.exercise_id)::int AS muscles_trained
  `);

  const top = await db.execute<{ muscle_id: string; muscle_name: string; cnt: string | number; [key: string]: unknown }>(sql`
    SELECT e.muscle_id, m.name AS muscle_name, COUNT(p.id)::int AS cnt
    FROM ${prsTable} p
    JOIN ${exercisesTable} e ON e.id = p.exercise_id
    JOIN ${musclesTable} m ON m.id = e.muscle_id
    GROUP BY e.muscle_id, m.name
    ORDER BY cnt DESC
    LIMIT 1
  `);

  interface PrJoin {
    id: string;
    exercise_id: string;
    exercise_name: string;
    muscle_id: string;
    muscle_name: string;
    weight: string;
    reps: number;
    unit: string;
    notes: string | null;
    performed_at: Date;
    created_at: Date;
    [key: string]: unknown;
  }

  const heaviestRows = await db.execute<PrJoin>(sql`
    SELECT p.id, p.exercise_id, e.name AS exercise_name, e.muscle_id, m.name AS muscle_name,
           p.weight, p.reps, p.unit, p.notes, p.performed_at, p.created_at
    FROM ${prsTable} p
    JOIN ${exercisesTable} e ON e.id = p.exercise_id
    JOIN ${musclesTable} m ON m.id = e.muscle_id
    ORDER BY p.weight DESC, p.performed_at DESC
    LIMIT 1
  `);

  const latestRows = await db.execute<PrJoin>(sql`
    SELECT p.id, p.exercise_id, e.name AS exercise_name, e.muscle_id, m.name AS muscle_name,
           p.weight, p.reps, p.unit, p.notes, p.performed_at, p.created_at
    FROM ${prsTable} p
    JOIN ${exercisesTable} e ON e.id = p.exercise_id
    JOIN ${musclesTable} m ON m.id = e.muscle_id
    ORDER BY p.performed_at DESC, p.created_at DESC
    LIMIT 1
  `);

  function rowToPr(r: PrJoin) {
    return {
      id: r.id,
      exerciseId: r.exercise_id,
      exerciseName: r.exercise_name,
      muscleId: r.muscle_id,
      muscleName: r.muscle_name,
      weight: Number(r.weight),
      reps: r.reps,
      unit: r.unit,
      notes: r.notes,
      performedAt: new Date(r.performed_at).toISOString(),
      createdAt: new Date(r.created_at).toISOString(),
    };
  }

  res.json({
    totalPrs: Number(totals.rows[0]?.total_prs ?? 0),
    totalExercises: Number(totals.rows[0]?.total_exercises ?? 0),
    musclesTrained: Number(totals.rows[0]?.muscles_trained ?? 0),
    topMuscleId: top.rows[0]?.muscle_id ?? null,
    topMuscleName: top.rows[0]?.muscle_name ?? null,
    heaviestPr: heaviestRows.rows[0] ? rowToPr(heaviestRows.rows[0]) : null,
    latestPr: latestRows.rows[0] ? rowToPr(latestRows.rows[0]) : null,
  });
});

export default router;
