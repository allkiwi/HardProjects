import { pgTable, text, serial, timestamp, bigint } from "drizzle-orm/pg-core";

export const gmailTokens = pgTable("gmail_tokens", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id").notNull().unique(),
  email: text("email").notNull(),
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token"),
  expiresAt: bigint("expires_at", { mode: "number" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type GmailToken = typeof gmailTokens.$inferSelect;
