import { Router } from "express";
import { db } from "@workspace/db";
import { correspondence, risks, tasks, projects, members } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { sql } from "drizzle-orm";
import Anthropic from "@anthropic-ai/sdk";
import {
  AnalyzeProjectParams,
  SimulateProjectParams,
} from "@workspace/api-zod";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const router = Router({ mergeParams: true });

// Analyze project correspondence for risks
router.post("/:projectId/analyze", async (req, res) => {
  const { projectId } = AnalyzeProjectParams.parse({ projectId: Number(req.params.projectId) });

  // Get unanalyzed correspondence
  const unanalyzed = await db
    .select()
    .from(correspondence)
    .where(and(eq(correspondence.projectId, projectId), eq(correspondence.aiAnalyzed, false)))
    .orderBy(sql`${correspondence.createdAt} desc`)
    .limit(20);

  if (unanalyzed.length === 0) {
    return res.json({
      projectId,
      analysedCount: 0,
      summary: "No new correspondence to analyze.",
      flaggedRisks: [],
    });
  }

  const corrText = unanalyzed
    .map((c) => `[${c.type} from ${c.authorName} at ${c.createdAt.toISOString()}]\n${c.content}`)
    .join("\n\n---\n\n");

  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8192,
    messages: [
      {
        role: "user",
        content: `You are a project risk analyst. Analyze the following project correspondence and identify risks. 
        
For each risk found, provide a JSON object with these fields:
- title: concise risk title (max 80 chars)
- description: 1-2 sentence explanation of the risk
- severity: one of "low", "medium", "high", "critical"
- suggestion: brief mitigation suggestion

Return a JSON object with:
- summary: A 2-3 sentence overall assessment
- risks: array of risk objects (empty array if no risks found)

Only flag genuine risks - schedule concerns, blockers, assumptions, supplier delays, technical blockers, knowledge gaps.

Correspondence to analyze:
${corrText}

Respond ONLY with valid JSON.`,
      },
    ],
  });

  const content = message.content[0];
  if (content.type !== "text") throw new Error("Unexpected response type");

  let parsed: { summary: string; risks: Array<{ title: string; description: string; severity: string; suggestion: string }> };
  try {
    const jsonMatch = content.text.match(/\{[\s\S]*\}/);
    parsed = JSON.parse(jsonMatch?.[0] ?? content.text);
  } catch {
    parsed = { summary: content.text, risks: [] };
  }

  // Mark correspondence as analyzed
  await Promise.all(
    unanalyzed.map((c) =>
      db.update(correspondence).set({ aiAnalyzed: true }).where(eq(correspondence.id, c.id))
    )
  );

  // Insert flagged risks
  const insertedRisks = await Promise.all(
    (parsed.risks ?? []).map(async (r) => {
      const [risk] = await db.insert(risks).values({
        title: r.title,
        description: `${r.description}\n\nSuggested mitigation: ${r.suggestion}`,
        severity: (r.severity as typeof risks.$inferInsert["severity"]) ?? "medium",
        status: "open",
        projectId,
        detectedBy: "ai",
      }).returning();
      return {
        ...risk,
        severity: risk.severity as string,
        status: risk.status as string,
        detectedBy: risk.detectedBy as string,
        createdAt: risk.createdAt.toISOString(),
      };
    })
  );

  res.json({
    projectId,
    analysedCount: unanalyzed.length,
    summary: parsed.summary ?? "Analysis complete.",
    flaggedRisks: insertedRisks,
  });
});

// Monte Carlo simulation
router.get("/:projectId/simulate", async (req, res) => {
  const { projectId } = SimulateProjectParams.parse({ projectId: Number(req.params.projectId) });

  const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
  if (!project) return res.status(404).json({ error: "Project not found" });

  const allTasks = await db.select().from(tasks).where(eq(tasks.projectId, projectId));
  const allRisks = await db.select().from(risks).where(eq(risks.projectId, projectId));
  const allMembers = await db.select().from(members).where(eq(members.projectId, projectId));

  const taskSummary = allTasks.map((t) => ({
    title: t.title,
    status: t.status,
    priority: t.priority,
    estimatedDays: t.estimatedDays,
    actualDays: t.actualDays,
    dueDate: t.dueDate,
  }));

  const riskSummary = allRisks
    .filter((r) => r.status === "open" || r.status === "monitoring")
    .map((r) => ({ title: r.title, severity: r.severity, detectedBy: r.detectedBy }));

  const message = await anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8192,
    messages: [
      {
        role: "user",
        content: `You are a project delivery analyst. Run a Monte Carlo simulation analysis on this project and predict outcomes.

Project: ${project.name}
Start Date: ${project.startDate ?? "Not set"}
Target End Date: ${project.endDate ?? "Not set"}
Team Size: ${allMembers.length}
Status: ${project.status}

Tasks (${allTasks.length} total):
${JSON.stringify(taskSummary, null, 2)}

Open Risks (${riskSummary.length}):
${JSON.stringify(riskSummary, null, 2)}

Based on the task completion rates, risks, and typical project delay patterns, simulate 1000 project completion scenarios and return a JSON object with:
- p50Date: ISO date string for the 50th percentile completion (most likely)
- p75Date: ISO date string for 75th percentile
- p90Date: ISO date string for 90th percentile (worst-case planning)
- delayProbability: integer 0-100, probability of missing target end date
- onTimeConfidence: integer 0-100, confidence of on-time delivery
- bottlenecks: array of 3-5 short strings identifying the main delay drivers
- narrative: 3-4 sentence plain-English summary of the simulation results and recommendations

Use today's date (${new Date().toISOString().split("T")[0]}) as reference. If no end date is set, estimate based on remaining work.

Respond ONLY with valid JSON.`,
      },
    ],
  });

  const content = message.content[0];
  if (content.type !== "text") throw new Error("Unexpected response type");

  let parsed: {
    p50Date: string | null;
    p75Date: string | null;
    p90Date: string | null;
    delayProbability: number;
    onTimeConfidence: number;
    bottlenecks: string[];
    narrative: string;
  };
  try {
    const jsonMatch = content.text.match(/\{[\s\S]*\}/);
    parsed = JSON.parse(jsonMatch?.[0] ?? content.text);
  } catch {
    parsed = {
      p50Date: null,
      p75Date: null,
      p90Date: null,
      delayProbability: 0,
      onTimeConfidence: 100,
      bottlenecks: [],
      narrative: content.text,
    };
  }

  res.json({ projectId, ...parsed });
});

export { router as aiRouter };
