import { Router, type IRouter } from "express";
import { randomUUID } from "node:crypto";
import { sql, eq } from "drizzle-orm";
import { db, exercisesTable, musclesTable, prsTable } from "@workspace/db";
import {
  CreateExerciseBody,
  DeleteExerciseParams,
  ListExercisesQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/exercises", async (req, res) => {
  const parsed = ListExercisesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query" });
    return;
  }
  const { muscleId } = parsed.data;

  const rows = await db.execute<{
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
    ${muscleId ? sql`WHERE e.muscle_id = ${muscleId}` : sql``}
    GROUP BY e.id, m.name
    ORDER BY m.name, e.name
  `);

  res.json(
    rows.rows.map((r) => ({
      id: r.id,
      name: r.name,
      muscleId: r.muscle_id,
      muscleName: r.muscle_name,
      prCount: Number(r.pr_count),
      bestWeight: r.best_weight !== null ? Number(r.best_weight) : null,
      createdAt: new Date(r.created_at).toISOString(),
    })),
  );
});

router.post("/exercises", async (req, res) => {
  const parsed = CreateExerciseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body", details: parsed.error.flatten() });
    return;
  }
  const { name, muscleId } = parsed.data;

  const muscle = await db
    .select()
    .from(musclesTable)
    .where(eq(musclesTable.id, muscleId))
    .limit(1);
  if (muscle.length === 0) {
    res.status(400).json({ error: "Unknown muscleId" });
    return;
  }

  const id = randomUUID();
  const [inserted] = await db
    .insert(exercisesTable)
    .values({ id, name: name.trim(), muscleId })
    .returning();

  res.status(201).json({
    id: inserted.id,
    name: inserted.name,
    muscleId: inserted.muscleId,
    muscleName: muscle[0].name,
    prCount: 0,
    bestWeight: null,
    createdAt: inserted.createdAt.toISOString(),
  });
});

router.delete("/exercises/:exerciseId", async (req, res) => {
  const parsed = DeleteExerciseParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid exerciseId" });
    return;
  }
  await db.delete(exercisesTable).where(eq(exercisesTable.id, parsed.data.exerciseId));
  res.status(204).send();
});

export default router;
