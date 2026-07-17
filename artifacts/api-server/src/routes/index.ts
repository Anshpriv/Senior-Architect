import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import dashboardRouter from "./dashboard";
import departmentsRouter from "./departments";
import studentsRouter from "./students";
import documentsRouter from "./documents";
import uploadsRouter from "./uploads";
import aiRouter from "./ai";
import activityRouter from "./activity";
import notificationsRouter from "./notifications";
import searchRouter from "./search";
import exportRouter from "./export";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(dashboardRouter);
router.use(departmentsRouter);
router.use(studentsRouter);
router.use(documentsRouter);
router.use(uploadsRouter);
router.use(aiRouter);
router.use(activityRouter);
router.use(notificationsRouter);
router.use(searchRouter);
router.use(exportRouter);

export default router;
