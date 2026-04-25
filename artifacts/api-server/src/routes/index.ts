import { Router, type IRouter } from "express";
import healthRouter from "./health";
import musclesRouter from "./muscles";
import exercisesRouter from "./exercises";
import prsRouter from "./prs";
import summaryRouter from "./summary";
import { ensureSeed } from "../lib/seed";

const router: IRouter = Router();

router.use(healthRouter);
router.use(musclesRouter);
router.use(exercisesRouter);
router.use(prsRouter);
router.use(summaryRouter);

ensureSeed().catch((err) => {
  // eslint-disable-next-line no-console
  console.error("Seed failed", err);
});

export default router;
