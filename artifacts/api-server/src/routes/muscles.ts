import { Router, type IRouter } from "express";
import { sql, eq } from "drizzle-orm";
import { db, musclesTable, exercisesTable, prsTable } from "@workspace/db";
import { GetMuscleDetailParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/muscles", async (_req, res) => {
  const rows = await db.select().from(musclesTable).orderBy(musclesTable.name);
  res.json(rows);
});

router.get("/muscles/stats", async (_req, res) => {
  const rows = await db.execute<{
    muscle_id: string;
    muscle_name: string;
    pr_count: string | number;
    exercise_count: string | number;
    best_weight: string | null;
    best_exercise_name: string | null;
    latest_pr_date: Date | null;
  }>(sql`
    WITH ex_counts AS (
      SELECT muscle_id, COUNT(*)::int AS exercise_count
      FROM ${exercisesTable}
      GROUP BY muscle_id
    ),
    pr_agg AS (
      SELECT e.muscle_id,
             COUNT(p.id)::int AS pr_count,
             MAX(p.weight) AS best_weight,
             MAX(p.performed_at) AS latest_pr_date
      FROM ${exercisesTable} e
      LEFT JOIN ${prsTable} p ON p.exercise_id = e.id
      GROUP BY e.muscle_id
    ),
    best_lift AS (
      SELECT DISTINCT ON (e.muscle_id)
        e.muscle_id,
        e.name AS best_exercise_name,
        p.weight AS best_weight
      FROM ${prsTable} p
      JOIN ${exercisesTable} e ON e.id = p.exercise_id
      ORDER BY e.muscle_id, p.weight DESC, p.performed_at DESC
    )
    SELECT
      m.id AS muscle_id,
      m.name AS muscle_name,
      COALESCE(pa.pr_count, 0) AS pr_count,
      COALESCE(ec.exercise_count, 0) AS exercise_count,
      bl.best_weight,
      bl.best_exercise_name,
      pa.latest_pr_date
    FROM ${musclesTable} m
    LEFT JOIN ex_counts ec ON ec.muscle_id = m.id
    LEFT JOIN pr_agg pa ON pa.muscle_id = m.id
    LEFT JOIN best_lift bl ON bl.muscle_id = m.id
    ORDER BY m.name
  `);

  const out = rows.rows.map((r) => ({
    muscleId: r.muscle_id,
    muscleName: r.muscle_name,
    prCount: Number(r.pr_count),
    exerciseCount: Number(r.exercise_count),
    bestWeight: r.best_weight !== null ? Number(r.best_weight) : null,
    bestExerciseName: r.best_exercise_name,
    latestPrDate: r.latest_pr_date ? new Date(r.latest_pr_date).toISOString() : null,
  }));
  res.json(out);
});

router.get("/muscles/:muscleId", async (req, res) => {
  const parsed = GetMuscleDetailParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid muscleId" });
    return;
  }
  const { muscleId } = parsed.data;

  const muscle = await db
    .select()
    .from(musclesTable)
    .where(eq(musclesTable.id, muscleId))
    .limit(1);
  if (muscle.length === 0) {
    res.status(404).json({ error: "Muscle not found" });
    return;
  }

  const exerciseRows = await db.execute<{
    id: string;
    name: string;
    muscle_id: string;
    muscle_name: string;
    created_at: Date;
    pr_count: string | number;
    best_weight: string | null;
    [key: string]: unknown;
  }>(sql`
    SELECT e.id, e.name, e.muscle_id, m.name AS muscle_name, e.created_at,
      COALESCE(COUNT(p.id), 0)::int AS pr_count,
      MAX(p.weight) AS best_weight
    FROM ${exercisesTable} e
    JOIN ${musclesTable} m ON m.id = e.muscle_id
    LEFT JOIN ${prsTable} p ON p.exercise_id = e.id
    WHERE e.muscle_id = ${muscleId}
    GROUP BY e.id, m.name
    ORDER BY e.name
  `);

  const exercises = exerciseRows.rows.map((r) => ({
    id: r.id,
    name: r.name,
    muscleId: r.muscle_id,
    muscleName: r.muscle_name,
    prCount: Number(r.pr_count),
    bestWeight: r.best_weight !== null ? Number(r.best_weight) : null,
    createdAt: new Date(r.created_at).toISOString(),
  }));

  const prRows = await db.execute<{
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
  }>(sql`
    SELECT p.id, p.exercise_id, e.name AS exercise_name, e.muscle_id, m.name AS muscle_name,
           p.weight, p.reps, p.unit, p.notes, p.performed_at, p.created_at
    FROM ${prsTable} p
    JOIN ${exercisesTable} e ON e.id = p.exercise_id
    JOIN ${musclesTable} m ON m.id = e.muscle_id
    WHERE e.muscle_id = ${muscleId}
    ORDER BY p.performed_at DESC, p.created_at DESC
    LIMIT 25
  `);

  const recentPrs = prRows.rows.map((r) => ({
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
  }));

  const totalPrCountRows = await db.execute<{ cnt: string | number; [key: string]: unknown }>(sql`
    SELECT COUNT(p.id)::int AS cnt
    FROM ${prsTable} p
    JOIN ${exercisesTable} e ON e.id = p.exercise_id
    WHERE e.muscle_id = ${muscleId}
  `);

  const stat = {
    muscleId,
    muscleName: muscle[0].name,
    prCount: Number(totalPrCountRows.rows[0]?.cnt ?? 0),
    exerciseCount: exercises.length,
    bestWeight: exercises.reduce<number | null>((acc, e) => {
      if (e.bestWeight === null) return acc;
      if (acc === null) return e.bestWeight;
      return Math.max(acc, e.bestWeight);
    }, null),
    bestExerciseName: (() => {
      let best: { name: string; weight: number } | null = null;
      for (const e of exercises) {
        if (e.bestWeight !== null && (best === null || e.bestWeight > best.weight)) {
          best = { name: e.name, weight: e.bestWeight };
        }
      }
      return best?.name ?? null;
    })(),
    latestPrDate: recentPrs[0]?.performedAt ?? null,
  };

  res.json({
    muscle: muscle[0],
    exercises,
    recentPrs,
    stat,
  });
});

export default router;
