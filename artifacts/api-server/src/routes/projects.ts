import { Router } from "express";
import { db } from "@workspace/db";
import { projects, members, tasks, risks, correspondence } from "@workspace/db";
import { eq, and, count, sql } from "drizzle-orm";
import {
  CreateProjectBody,
  UpdateProjectBody,
  GetProjectParams,
  UpdateProjectParams,
  DeleteProjectParams,
  GetProjectDashboardParams,
} from "@workspace/api-zod";

const router = Router();

// List all projects
router.get("/", async (req, res) => {
  const rows = await db.select().from(projects).orderBy(sql`${projects.createdAt} desc`);
  const result = rows.map((p) => ({
    ...p,
    status: p.status as string,
    createdAt: p.createdAt.toISOString(),
  }));
  res.json(result);
});

// Create project
router.post("/", async (req, res) => {
  const body = CreateProjectBody.parse(req.body);
  const [row] = await db.insert(projects).values({
    name: body.name,
    description: body.description,
    status: (body.status as typeof projects.$inferInsert["status"]) ?? "planning",
    startDate: body.startDate,
    endDate: body.endDate,
  }).returning();
  res.status(201).json({ ...row, status: row.status as string, createdAt: row.createdAt.toISOString() });
});

// Get project
router.get("/:projectId", async (req, res) => {
  const { projectId } = GetProjectParams.parse({ projectId: Number(req.params.projectId) });
  const [row] = await db.select().from(projects).where(eq(projects.id, projectId));
  if (!row) return res.status(404).json({ error: "Project not found" });
  res.json({ ...row, status: row.status as string, createdAt: row.createdAt.toISOString() });
});

// Update project
router.patch("/:projectId", async (req, res) => {
  const { projectId } = UpdateProjectParams.parse({ projectId: Number(req.params.projectId) });
  const body = UpdateProjectBody.parse(req.body);
  const [row] = await db.update(projects).set({
    ...(body.name !== undefined && { name: body.name }),
    ...(body.description !== undefined && { description: body.description }),
    ...(body.status !== undefined && { status: body.status as typeof projects.$inferInsert["status"] }),
    ...(body.startDate !== undefined && { startDate: body.startDate }),
    ...(body.endDate !== undefined && { endDate: body.endDate }),
    ...(body.healthScore !== undefined && { healthScore: body.healthScore }),
  }).where(eq(projects.id, projectId)).returning();
  if (!row) return res.status(404).json({ error: "Project not found" });
  res.json({ ...row, status: row.status as string, createdAt: row.createdAt.toISOString() });
});

// Delete project
router.delete("/:projectId", async (req, res) => {
  const { projectId } = DeleteProjectParams.parse({ projectId: Number(req.params.projectId) });
  await db.delete(projects).where(eq(projects.id, projectId));
  res.status(204).send();
});

// Get project dashboard
router.get("/:projectId/dashboard", async (req, res) => {
  const { projectId } = GetProjectDashboardParams.parse({ projectId: Number(req.params.projectId) });

  const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
  if (!project) return res.status(404).json({ error: "Project not found" });

  // Task stats
  const allTasks = await db.select().from(tasks).where(eq(tasks.projectId, projectId));
  const taskStats = {
    total: allTasks.length,
    todo: allTasks.filter((t) => t.status === "todo").length,
    inProgress: allTasks.filter((t) => t.status === "in_progress").length,
    blocked: allTasks.filter((t) => t.status === "blocked").length,
    done: allTasks.filter((t) => t.status === "done").length,
  };

  // Risk stats
  const allRisks = await db.select().from(risks).where(eq(risks.projectId, projectId));
  const riskStats = {
    total: allRisks.length,
    open: allRisks.filter((r) => r.status === "open").length,
    mitigated: allRisks.filter((r) => r.status === "mitigated" || r.status === "resolved").length,
    critical: allRisks.filter((r) => r.severity === "critical").length,
    high: allRisks.filter((r) => r.severity === "high").length,
  };

  // Recent risks (last 5)
  const recentRisks = allRisks
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 5)
    .map((r) => ({
      ...r,
      severity: r.severity as string,
      status: r.status as string,
      detectedBy: r.detectedBy as string,
      createdAt: r.createdAt.toISOString(),
    }));

  // Recent correspondence (last 5)
  const recentCorr = await db
    .select()
    .from(correspondence)
    .where(eq(correspondence.projectId, projectId))
    .orderBy(sql`${correspondence.createdAt} desc`)
    .limit(5);

  const recentCorrespondence = recentCorr.map((c) => ({
    ...c,
    type: c.type as string,
    createdAt: c.createdAt.toISOString(),
  }));

  // Calculate health score
  let healthScore = 100;
  if (taskStats.blocked > 0) healthScore -= taskStats.blocked * 10;
  if (riskStats.critical > 0) healthScore -= riskStats.critical * 15;
  if (riskStats.high > 0) healthScore -= riskStats.high * 8;
  if (riskStats.open > 3) healthScore -= (riskStats.open - 3) * 5;
  healthScore = Math.max(0, Math.min(100, healthScore));

  res.json({
    projectId,
    healthScore,
    taskStats,
    riskStats,
    recentRisks,
    recentCorrespondence,
  });
});

export { router as projectsRouter };
