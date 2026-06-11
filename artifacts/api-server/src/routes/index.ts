import { Router, type IRouter } from "express";
import healthRouter from "./health";
import usersRouter from "./users";
import hostsRouter from "./hosts";
import checksRouter from "./checks";
import incidentsRouter from "./incidents";
import dashboardRouter from "./dashboard";
import subscriptionsRouter from "./subscriptions";
import billingRouter from "./billing";
import aiRouter from "./ai";
import reportsRouter from "./reports";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(usersRouter);
router.use(hostsRouter);
router.use(checksRouter);
router.use(incidentsRouter);
router.use(dashboardRouter);
router.use(subscriptionsRouter);
router.use(billingRouter);
router.use(aiRouter);
router.use(reportsRouter);
router.use(adminRouter);

export default router;
