import { pgTable, text, serial, integer, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projects } from "./projects";
import { tasks } from "./tasks";

export const riskSeverityEnum = pgEnum("risk_severity", ["low", "medium", "high", "critical"]);
export const riskStatusEnum = pgEnum("risk_status", ["open", "monitoring", "mitigated", "resolved"]);
export const riskDetectedByEnum = pgEnum("risk_detected_by", ["ai", "manual"]);

export const risks = pgTable("risks", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  severity: riskSeverityEnum("severity").notNull().default("medium"),
  status: riskStatusEnum("status").notNull().default("open"),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  taskId: integer("task_id").references(() => tasks.id, { onDelete: "set null" }),
  detectedBy: riskDetectedByEnum("detected_by").notNull().default("manual"),
  mitigationPlan: text("mitigation_plan"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertRiskSchema = createInsertSchema(risks).omit({ id: true, createdAt: true });
export type InsertRisk = z.infer<typeof insertRiskSchema>;
export type Risk = typeof risks.$inferSelect;
