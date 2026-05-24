import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";

export const syncedEmails = pgTable("synced_emails", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id").notNull(),
  gmailMessageId: text("gmail_message_id").notNull().unique(),
  subject: text("subject"),
  fromEmail: text("from_email"),
  fromName: text("from_name"),
  snippet: text("snippet"),
  body: text("body"),
  receivedAt: timestamp("received_at"),
  projectId: integer("project_id"),
  extractedTasks: text("extracted_tasks"),
  aiProcessed: integer("ai_processed").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type SyncedEmail = typeof syncedEmails.$inferSelect;
