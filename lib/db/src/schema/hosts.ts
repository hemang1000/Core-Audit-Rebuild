import { pgTable, text, serial, integer, timestamp, boolean, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const hostsTable = pgTable("hosts", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  name: text("name").notNull(),
  type: text("type").notNull().default("http"),
  target: text("target").notNull(),
  port: integer("port"),
  status: text("status").notNull().default("unknown"),
  lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
  lastResponseTimeMs: integer("last_response_time_ms"),
  uptimePercent: real("uptime_percent"),
  checkIntervalSeconds: integer("check_interval_seconds").notNull().default(60),
  alertEmail: text("alert_email"),
  isActive: boolean("is_active").notNull().default(true),
  tags: text("tags"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertHostSchema = createInsertSchema(hostsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertHost = z.infer<typeof insertHostSchema>;
export type Host = typeof hostsTable.$inferSelect;
