import { pgTable, text } from "drizzle-orm/pg-core";

export const musclesTable = pgTable("muscles", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  group: text("group").notNull(),
  side: text("side").notNull(),
});

export type Muscle = typeof musclesTable.$inferSelect;
