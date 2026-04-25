import { Router, type IRouter } from "express";
import { randomUUID } from "node:crypto";
import { sql, eq } from "drizzle-orm";
import { db, exercisesTable, musclesTable, prsTable } from "@workspace/db";
import {
  CreatePrBody,
  DeletePrParams,
  ListPrsQueryParams,
  ListRecentPrsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

interface PrJoinRow {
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

function rowToPr(r: PrJoinRow) {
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

router.get("/prs", async (req, res) => {
  const parsed = ListPrsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query" });
    return;
  }
  const { muscleId, exerciseId, limit } = parsed.data;
  const limitVal = limit ?? 100;

  const conditions = [];
  if (muscleId) conditions.push(sql`e.muscle_id = ${muscleId}`);
  if (exerciseId) conditions.push(sql`p.exercise_id = ${exerciseId}`);

  const whereClause = conditions.length
    ? sql`WHERE ${sql.join(conditions, sql` AND `)}`
    : sql``;

  const rows = await db.execute<PrJoinRow>(sql`
    SELECT p.id, p.exercise_id, e.name AS exercise_name, e.muscle_id, m.name AS muscle_name,
           p.weight, p.reps, p.unit, p.notes, p.performed_at, p.created_at
    FROM ${prsTable} p
    JOIN ${exercisesTable} e ON e.id = p.exercise_id
    JOIN ${musclesTable} m ON m.id = e.muscle_id
    ${whereClause}
    ORDER BY p.performed_at DESC, p.created_at DESC
    LIMIT ${limitVal}
  `);

  res.json(rows.rows.map(rowToPr));
});

router.get("/prs/recent", async (req, res) => {
  const parsed = ListRecentPrsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query" });
    return;
  }
  const limitVal = parsed.data.limit ?? 10;

  const rows = await db.execute<PrJoinRow>(sql`
    SELECT p.id, p.exercise_id, e.name AS exercise_name, e.muscle_id, m.name AS muscle_name,
           p.weight, p.reps, p.unit, p.notes, p.performed_at, p.created_at
    FROM ${prsTable} p
    JOIN ${exercisesTable} e ON e.id = p.exercise_id
    JOIN ${musclesTable} m ON m.id = e.muscle_id
    ORDER BY p.performed_at DESC, p.created_at DESC
    LIMIT ${limitVal}
  `);

  res.json(rows.rows.map(rowToPr));
});

router.post("/prs", async (req, res) => {
  const parsed = CreatePrBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid body", details: parsed.error.flatten() });
    return;
  }
  const { exerciseId, weight, reps, unit, notes, performedAt } = parsed.data;

  const exercise = await db
    .select()
    .from(exercisesTable)
    .where(eq(exercisesTable.id, exerciseId))
    .limit(1);
  if (exercise.length === 0) {
    res.status(400).json({ error: "Unknown exerciseId" });
    return;
  }

  const id = randomUUID();
  const performed = performedAt ? new Date(performedAt) : new Date();

  await db.insert(prsTable).values({
    id,
    exerciseId,
    weight: String(weight),
    reps,
    unit,
    notes: notes ?? null,
    performedAt: performed,
  });

  const rows = await db.execute<PrJoinRow>(sql`
    SELECT p.id, p.exercise_id, e.name AS exercise_name, e.muscle_id, m.name AS muscle_name,
           p.weight, p.reps, p.unit, p.notes, p.performed_at, p.created_at
    FROM ${prsTable} p
    JOIN ${exercisesTable} e ON e.id = p.exercise_id
    JOIN ${musclesTable} m ON m.id = e.muscle_id
    WHERE p.id = ${id}
  `);

  res.status(201).json(rowToPr(rows.rows[0]));
});

router.delete("/prs/:prId", async (req, res) => {
  const parsed = DeletePrParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid prId" });
    return;
  }
  await db.delete(prsTable).where(eq(prsTable.id, parsed.data.prId));
  res.status(204).send();
});

export default router;
