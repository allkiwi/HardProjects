import { Router } from "express";
import { getAuth } from "@clerk/express";
import { google } from "googleapis";
import { db } from "@workspace/db";
import { gmailTokens, syncedEmails } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import Anthropic from "@anthropic-ai/sdk";

const router = Router();

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

function getOAuthClient() {
  const domains = (process.env.REPLIT_DOMAINS ?? "").split(",").filter(Boolean);
  const primaryDomain = domains[0] ?? "localhost";
  const redirectUri =
    process.env.NODE_ENV === "production"
      ? `https://${primaryDomain}/api/gmail/callback`
      : `https://${primaryDomain}/api/gmail/callback`;

  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    redirectUri,
  );
}

function requireAuth(req: any, res: any, next: any) {
  const auth = getAuth(req);
  const userId = auth?.userId;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  req.userId = userId;
  next();
}

router.get("/gmail/auth-url", requireAuth, (req: any, res) => {
  const oauth2Client = getOAuthClient();
  const url = oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: [
      "https://www.googleapis.com/auth/gmail.readonly",
      "https://www.googleapis.com/auth/userinfo.email",
    ],
    state: req.userId,
  });
  res.json({ url });
});

router.get("/gmail/callback", async (req, res) => {
  const { code, state: userId } = req.query as { code: string; state: string };
  if (!code) return res.status(400).json({ error: "Missing code" });
  if (!userId) return res.redirect("/?gmail_error=no_session");

  const oauth2Client = getOAuthClient();
  const { tokens } = await oauth2Client.getToken(code);
  oauth2Client.setCredentials(tokens);

  const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
  const userInfo = await oauth2.userinfo.get();
  const email = userInfo.data.email ?? "";

  await db
    .insert(gmailTokens)
    .values({
      clerkUserId: userId,
      email,
      accessToken: tokens.access_token!,
      refreshToken: tokens.refresh_token ?? null,
      expiresAt: tokens.expiry_date ?? null,
    })
    .onConflictDoUpdate({
      target: gmailTokens.clerkUserId,
      set: {
        email,
        accessToken: tokens.access_token!,
        refreshToken: tokens.refresh_token ?? null,
        expiresAt: tokens.expiry_date ?? null,
        updatedAt: new Date(),
      },
    });

  const domains = (process.env.REPLIT_DOMAINS ?? "").split(",").filter(Boolean);
  const primaryDomain = domains[0] ?? "localhost";
  res.redirect(`https://${primaryDomain}/gmail?gmail_connected=1`);
});

router.get("/gmail/status", requireAuth, async (req: any, res) => {
  const token = await db.query.gmailTokens.findFirst({
    where: eq(gmailTokens.clerkUserId, req.userId),
  });
  res.json({ connected: !!token, email: token?.email ?? null });
});

router.post("/gmail/sync", requireAuth, async (req: any, res) => {
  const token = await db.query.gmailTokens.findFirst({
    where: eq(gmailTokens.clerkUserId, req.userId),
  });
  if (!token) return res.status(400).json({ error: "Gmail not connected" });

  const oauth2Client = getOAuthClient();
  oauth2Client.setCredentials({
    access_token: token.accessToken,
    refresh_token: token.refreshToken,
    expiry_date: token.expiresAt,
  });

  oauth2Client.on("tokens", async (newTokens) => {
    if (newTokens.access_token) {
      await db
        .update(gmailTokens)
        .set({
          accessToken: newTokens.access_token,
          expiresAt: newTokens.expiry_date ?? token.expiresAt,
          updatedAt: new Date(),
        })
        .where(eq(gmailTokens.clerkUserId, req.userId));
    }
  });

  const gmail = google.gmail({ version: "v1", auth: oauth2Client });

  const listResp = await gmail.users.messages.list({
    userId: "me",
    maxResults: 40,
    q: "is:inbox",
  });

  const messages = listResp.data.messages ?? [];
  let newCount = 0;

  for (const msg of messages) {
    if (!msg.id) continue;

    const existing = await db.query.syncedEmails.findFirst({
      where: eq(syncedEmails.gmailMessageId, msg.id),
    });
    if (existing) continue;

    const full = await gmail.users.messages.get({
      userId: "me",
      id: msg.id,
      format: "full",
    });

    const headers = full.data.payload?.headers ?? [];
    const subject =
      headers.find((h) => h.name?.toLowerCase() === "subject")?.value ?? "";
    const from =
      headers.find((h) => h.name?.toLowerCase() === "from")?.value ?? "";
    const dateStr =
      headers.find((h) => h.name?.toLowerCase() === "date")?.value ?? "";

    const fromMatch = from.match(/^(?:"?([^"<]*)"?\s*)?<?([^>]+)>?$/);
    const fromName = fromMatch?.[1]?.trim() ?? from;
    const fromEmail = fromMatch?.[2]?.trim() ?? from;

    let body = "";
    const parts = full.data.payload?.parts ?? [];
    const textPart =
      parts.find((p) => p.mimeType === "text/plain") ??
      (full.data.payload?.mimeType === "text/plain" ? full.data.payload : null);
    if (textPart?.body?.data) {
      body = Buffer.from(textPart.body.data, "base64").toString("utf-8");
    }

    await db.insert(syncedEmails).values({
      clerkUserId: req.userId,
      gmailMessageId: msg.id,
      subject,
      fromEmail,
      fromName,
      snippet: full.data.snippet ?? "",
      body: body.slice(0, 4000),
      receivedAt: dateStr ? new Date(dateStr) : null,
    });

    newCount++;
  }

  res.json({ synced: newCount, total: messages.length });
});

router.get("/gmail/emails", requireAuth, async (req: any, res) => {
  const emails = await db.query.syncedEmails.findMany({
    where: eq(syncedEmails.clerkUserId, req.userId),
    orderBy: (t, { desc }) => [desc(t.receivedAt)],
    limit: 50,
  });
  res.json(emails);
});

router.post(
  "/gmail/extract-tasks/:emailId",
  requireAuth,
  async (req: any, res) => {
    const emailId = parseInt(req.params.emailId);
    const { projectId } = req.body as { projectId?: number };

    const email = await db.query.syncedEmails.findFirst({
      where: and(
        eq(syncedEmails.id, emailId),
        eq(syncedEmails.clerkUserId, req.userId),
      ),
    });
    if (!email) return res.status(404).json({ error: "Email not found" });

    const prompt = `You are a project manager assistant. Analyze this email and extract any action items or tasks.

Subject: ${email.subject}
From: ${email.fromName} <${email.fromEmail}>
Body:
${email.body || email.snippet}

Return a JSON array of tasks. Each task should have:
- "title": short actionable title (max 80 chars)
- "description": more detail if available
- "priority": "low" | "medium" | "high"
- "dueDate": ISO date string if mentioned, or null

Return ONLY valid JSON, no markdown fences. Example: [{"title":"...","description":"...","priority":"medium","dueDate":null}]`;

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    });

    const text =
      response.content[0].type === "text" ? response.content[0].text : "[]";

    let tasks: any[] = [];
    try {
      tasks = JSON.parse(text);
    } catch {
      tasks = [];
    }

    await db
      .update(syncedEmails)
      .set({
        extractedTasks: JSON.stringify(tasks),
        aiProcessed: 1,
        projectId: projectId ?? null,
      })
      .where(eq(syncedEmails.id, emailId));

    res.json({ tasks, emailId });
  },
);

export { router as gmailRouter };
