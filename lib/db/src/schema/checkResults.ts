import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const checkResultsTable = pgTable("check_results", {
  id: serial("id").primaryKey(),
  hostId: integer("host_id").notNull(),
  status: text("status").notNull(),
  responseTimeMs: integer("response_time_ms"),
  errorMessage: text("error_message"),
  checkedAt: timestamp("checked_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCheckResultSchema = createInsertSchema(checkResultsTable).omit({ id: true, checkedAt: true });
export type InsertCheckResult = z.infer<typeof insertCheckResultSchema>;
export type CheckResult = typeof checkResultsTable.$inferSelect;
