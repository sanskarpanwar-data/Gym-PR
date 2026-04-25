import {
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { exercisesTable } from "./exercises";

export const prsTable = pgTable("prs", {
  id: text("id").primaryKey(),
  exerciseId: text("exercise_id")
    .notNull()
    .references(() => exercisesTable.id, { onDelete: "cascade" }),
  weight: numeric("weight", { precision: 10, scale: 2 }).notNull(),
  reps: integer("reps").notNull(),
  unit: text("unit").notNull(),
  notes: text("notes"),
  performedAt: timestamp("performed_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Pr = typeof prsTable.$inferSelect;
