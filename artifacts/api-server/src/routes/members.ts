import { Router } from "express";
import { db } from "@workspace/db";
import { members } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  ListMembersParams,
  AddMemberParams,
  AddMemberBody,
  RemoveMemberParams,
} from "@workspace/api-zod";

const router = Router({ mergeParams: true });

// List members
router.get("/", async (req, res) => {
  const { projectId } = ListMembersParams.parse({ projectId: Number(req.params.projectId) });
  const rows = await db.select().from(members).where(eq(members.projectId, projectId));
  res.json(rows.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() })));
});

// Add member
router.post("/", async (req, res) => {
  const { projectId } = AddMemberParams.parse({ projectId: Number(req.params.projectId) });
  const body = AddMemberBody.parse(req.body);
  const [row] = await db.insert(members).values({
    name: body.name,
    email: body.email,
    role: body.role,
    projectId,
  }).returning();
  res.status(201).json({ ...row, createdAt: row.createdAt.toISOString() });
});

// Remove member
router.delete("/:memberId", async (req, res) => {
  const { projectId, memberId } = RemoveMemberParams.parse({
    projectId: Number(req.params.projectId),
    memberId: Number(req.params.memberId),
  });
  await db.delete(members).where(and(eq(members.id, memberId), eq(members.projectId, projectId)));
  res.status(204).send();
});

export { router as membersRouter };
