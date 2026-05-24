import { Router } from "express";
import { db } from "@workspace/db";
import { correspondence } from "@workspace/db";
import { eq } from "drizzle-orm";
import { sql } from "drizzle-orm";
import {
  ListCorrespondenceParams,
  AddCorrespondenceParams,
  AddCorrespondenceBody,
} from "@workspace/api-zod";

const router = Router({ mergeParams: true });

// List correspondence
router.get("/", async (req, res) => {
  const { projectId } = ListCorrespondenceParams.parse({ projectId: Number(req.params.projectId) });
  const rows = await db
    .select()
    .from(correspondence)
    .where(eq(correspondence.projectId, projectId))
    .orderBy(sql`${correspondence.createdAt} desc`);
  res.json(rows.map((c) => ({
    ...c,
    type: c.type as string,
    createdAt: c.createdAt.toISOString(),
  })));
});

// Add correspondence
router.post("/", async (req, res) => {
  const { projectId } = AddCorrespondenceParams.parse({ projectId: Number(req.params.projectId) });
  const body = AddCorrespondenceBody.parse(req.body);
  const [row] = await db.insert(correspondence).values({
    projectId,
    memberId: body.memberId,
    authorName: body.authorName,
    content: body.content,
    type: body.type as typeof correspondence.$inferInsert["type"],
    aiAnalyzed: false,
  }).returning();
  res.status(201).json({
    ...row,
    type: row.type as string,
    createdAt: row.createdAt.toISOString(),
  });
});

export { router as correspondenceRouter };
