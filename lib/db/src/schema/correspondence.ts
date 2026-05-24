import { pgTable, text, serial, integer, timestamp, boolean, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projects } from "./projects";
import { members } from "./members";

export const correspondenceTypeEnum = pgEnum("correspondence_type", ["email", "slack", "meeting_note", "status_update", "blocker_report"]);

export const correspondence = pgTable("correspondence", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  memberId: integer("member_id").references(() => members.id, { onDelete: "set null" }),
  authorName: text("author_name").notNull(),
  content: text("content").notNull(),
  type: correspondenceTypeEnum("type").notNull().default("status_update"),
  riskSignals: text("risk_signals"),
  aiAnalyzed: boolean("ai_analyzed").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertCorrespondenceSchema = createInsertSchema(correspondence).omit({ id: true, createdAt: true, aiAnalyzed: true, riskSignals: true });
export type InsertCorrespondence = z.infer<typeof insertCorrespondenceSchema>;
export type Correspondence = typeof correspondence.$inferSelect;
