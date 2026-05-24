import { Router } from "express";
import { db } from "@workspace/db";
import { risks } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  ListRisksParams,
  CreateRiskParams,
  CreateRiskBody,
  UpdateRiskParams,
  UpdateRiskBody,
} from "@workspace/api-zod";

const router = Router({ mergeParams: true });

// List risks
router.get("/", async (req, res) => {
  const { projectId } = ListRisksParams.parse({ projectId: Number(req.params.projectId) });
  const rows = await db.select().from(risks).where(eq(risks.projectId, projectId))
    .orderBy(risks.createdAt);
  res.json(rows.map((r) => ({
    ...r,
    severity: r.severity as string,
    status: r.status as string,
    detectedBy: r.detectedBy as string,
    createdAt: r.createdAt.toISOString(),
  })));
});

// Create risk
router.post("/", async (req, res) => {
  const { projectId } = CreateRiskParams.parse({ projectId: Number(req.params.projectId) });
  const body = CreateRiskBody.parse(req.body);
  const [row] = await db.insert(risks).values({
    title: body.title,
    description: body.description,
    severity: (body.severity as typeof risks.$inferInsert["severity"]) ?? "medium",
    status: (body.status as typeof risks.$inferInsert["status"]) ?? "open",
    projectId,
    taskId: body.taskId,
    detectedBy: "manual",
    mitigationPlan: body.mitigationPlan,
  }).returning();
  res.status(201).json({
    ...row,
    severity: row.severity as string,
    status: row.status as string,
    detectedBy: row.detectedBy as string,
    createdAt: row.createdAt.toISOString(),
  });
});

// Update risk
router.patch("/:riskId", async (req, res) => {
  const { projectId, riskId } = UpdateRiskParams.parse({
    projectId: Number(req.params.projectId),
    riskId: Number(req.params.riskId),
  });
  const body = UpdateRiskBody.parse(req.body);
  const [row] = await db.update(risks).set({
    ...(body.title !== undefined && { title: body.title }),
    ...(body.description !== undefined && { description: body.description }),
    ...(body.severity !== undefined && { severity: body.severity as typeof risks.$inferInsert["severity"] }),
    ...(body.status !== undefined && { status: body.status as typeof risks.$inferInsert["status"] }),
    ...(body.mitigationPlan !== undefined && { mitigationPlan: body.mitigationPlan }),
  }).where(and(eq(risks.id, riskId), eq(risks.projectId, projectId))).returning();
  if (!row) return res.status(404).json({ error: "Risk not found" });
  res.json({
    ...row,
    severity: row.severity as string,
    status: row.status as string,
    detectedBy: row.detectedBy as string,
    createdAt: row.createdAt.toISOString(),
  });
});

export { router as risksRouter };
