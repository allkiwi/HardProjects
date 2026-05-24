import { Router } from "express";
import { db } from "@workspace/db";
import { tasks, members } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  ListTasksParams,
  CreateTaskParams,
  CreateTaskBody,
  GetTaskParams,
  UpdateTaskParams,
  UpdateTaskBody,
  DeleteTaskParams,
} from "@workspace/api-zod";

const router = Router({ mergeParams: true });

// List tasks
router.get("/", async (req, res) => {
  const { projectId } = ListTasksParams.parse({ projectId: Number(req.params.projectId) });
  const rows = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      description: tasks.description,
      status: tasks.status,
      priority: tasks.priority,
      projectId: tasks.projectId,
      assigneeId: tasks.assigneeId,
      assigneeName: members.name,
      dueDate: tasks.dueDate,
      estimatedDays: tasks.estimatedDays,
      actualDays: tasks.actualDays,
      createdAt: tasks.createdAt,
    })
    .from(tasks)
    .leftJoin(members, eq(tasks.assigneeId, members.id))
    .where(eq(tasks.projectId, projectId));

  res.json(rows.map((t) => ({
    ...t,
    status: t.status as string,
    priority: t.priority as string,
    createdAt: t.createdAt.toISOString(),
  })));
});

// Create task
router.post("/", async (req, res) => {
  const { projectId } = CreateTaskParams.parse({ projectId: Number(req.params.projectId) });
  const body = CreateTaskBody.parse(req.body);
  const [row] = await db.insert(tasks).values({
    title: body.title,
    description: body.description,
    status: (body.status as typeof tasks.$inferInsert["status"]) ?? "todo",
    priority: (body.priority as typeof tasks.$inferInsert["priority"]) ?? "medium",
    projectId,
    assigneeId: body.assigneeId,
    dueDate: body.dueDate,
    estimatedDays: body.estimatedDays,
    actualDays: body.actualDays,
  }).returning();

  let assigneeName: string | null = null;
  if (row.assigneeId) {
    const [m] = await db.select().from(members).where(eq(members.id, row.assigneeId));
    assigneeName = m?.name ?? null;
  }

  res.status(201).json({
    ...row,
    assigneeName,
    status: row.status as string,
    priority: row.priority as string,
    createdAt: row.createdAt.toISOString(),
  });
});

// Get task
router.get("/:taskId", async (req, res) => {
  const { projectId, taskId } = GetTaskParams.parse({
    projectId: Number(req.params.projectId),
    taskId: Number(req.params.taskId),
  });
  const [row] = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      description: tasks.description,
      status: tasks.status,
      priority: tasks.priority,
      projectId: tasks.projectId,
      assigneeId: tasks.assigneeId,
      assigneeName: members.name,
      dueDate: tasks.dueDate,
      estimatedDays: tasks.estimatedDays,
      actualDays: tasks.actualDays,
      createdAt: tasks.createdAt,
    })
    .from(tasks)
    .leftJoin(members, eq(tasks.assigneeId, members.id))
    .where(and(eq(tasks.id, taskId), eq(tasks.projectId, projectId)));

  if (!row) return res.status(404).json({ error: "Task not found" });
  res.json({
    ...row,
    status: row.status as string,
    priority: row.priority as string,
    createdAt: row.createdAt.toISOString(),
  });
});

// Update task
router.patch("/:taskId", async (req, res) => {
  const { projectId, taskId } = UpdateTaskParams.parse({
    projectId: Number(req.params.projectId),
    taskId: Number(req.params.taskId),
  });
  const body = UpdateTaskBody.parse(req.body);

  const [row] = await db.update(tasks).set({
    ...(body.title !== undefined && { title: body.title }),
    ...(body.description !== undefined && { description: body.description }),
    ...(body.status !== undefined && { status: body.status as typeof tasks.$inferInsert["status"] }),
    ...(body.priority !== undefined && { priority: body.priority as typeof tasks.$inferInsert["priority"] }),
    ...(body.assigneeId !== undefined && { assigneeId: body.assigneeId }),
    ...(body.dueDate !== undefined && { dueDate: body.dueDate }),
    ...(body.estimatedDays !== undefined && { estimatedDays: body.estimatedDays }),
    ...(body.actualDays !== undefined && { actualDays: body.actualDays }),
  }).where(and(eq(tasks.id, taskId), eq(tasks.projectId, projectId))).returning();

  if (!row) return res.status(404).json({ error: "Task not found" });

  let assigneeName: string | null = null;
  if (row.assigneeId) {
    const [m] = await db.select().from(members).where(eq(members.id, row.assigneeId));
    assigneeName = m?.name ?? null;
  }

  res.json({
    ...row,
    assigneeName,
    status: row.status as string,
    priority: row.priority as string,
    createdAt: row.createdAt.toISOString(),
  });
});

// Delete task
router.delete("/:taskId", async (req, res) => {
  const { projectId, taskId } = DeleteTaskParams.parse({
    projectId: Number(req.params.projectId),
    taskId: Number(req.params.taskId),
  });
  await db.delete(tasks).where(and(eq(tasks.id, taskId), eq(tasks.projectId, projectId)));
  res.status(204).send();
});

export { router as tasksRouter };
