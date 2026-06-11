import { Router, type IRouter } from "express";
import { db, subscriptionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, getUserId } from "../middlewares/auth";
import { PLANS } from "../lib/plans";

const router: IRouter = Router();

// GET /subscription
router.get("/subscription", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);

  let [sub] = await db.select().from(subscriptionsTable).where(eq(subscriptionsTable.userId, userId));

  if (!sub) {
    [sub] = await db
      .insert(subscriptionsTable)
      .values({ userId, planId: "free", planName: "Free", status: "active", hostLimit: 10 })
      .returning();
  }

  res.json({
    id: sub.id,
    userId: sub.userId,
    planId: sub.planId,
    planName: sub.planName,
    status: sub.status,
    hostLimit: sub.hostLimit,
    renewalDate: sub.renewalDate?.toISOString() ?? null,
    cancelledAt: sub.cancelledAt?.toISOString() ?? null,
  });
});

// GET /subscription/plans
router.get("/subscription/plans", async (_req, res): Promise<void> => {
  const plans = Object.values(PLANS).map((p) => ({
    id: p.id,
    name: p.name,
    priceMonthly: p.priceMonthly,
    hostLimit: p.hostLimit,
    features: p.features,
    isPopular: p.isPopular ?? false,
  }));
  res.json(plans);
});

export default router;
