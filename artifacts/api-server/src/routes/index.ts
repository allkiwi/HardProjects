import { Router, type IRouter } from "express";
import healthRouter from "./health";
import { projectsRouter } from "./projects";
import { membersRouter } from "./members";
import { tasksRouter } from "./tasks";
import { risksRouter } from "./risks";
import { correspondenceRouter } from "./correspondence";
import { aiRouter } from "./ai";
import { gmailRouter } from "./gmail";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/projects", projectsRouter);
router.use("/projects/:projectId/members", membersRouter);
router.use("/projects/:projectId/tasks", tasksRouter);
router.use("/projects/:projectId/risks", risksRouter);
router.use("/projects/:projectId/correspondence", correspondenceRouter);
router.use("/projects", aiRouter);
router.use(gmailRouter);

export default router;
