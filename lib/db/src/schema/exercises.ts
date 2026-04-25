import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { musclesTable } from "./muscles";

export const exercisesTable = pgTable("exercises", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  muscleId: text("muscle_id")
    .notNull()
    .references(() => musclesTable.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type Exercise = typeof exercisesTable.$inferSelect;
