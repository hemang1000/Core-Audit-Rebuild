import { Router, type IRouter } from "express";
import Razorpay from "razorpay";
import crypto from "crypto";
import { db, subscriptionsTable, paymentsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, getUserId } from "../middlewares/auth";
import { getPlan, PLANS } from "../lib/plans";
import { logger } from "../lib/logger";

const router: IRouter = Router();

function getRazorpay() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) return null;
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}

// POST /billing/create-order
router.post("/billing/create-order", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const { planId } = req.body as { planId?: string };

  if (!planId) {
    res.status(400).json({ error: "planId is required" });
    return;
  }

  const plan = getPlan(planId);
  if (plan.priceMonthly === 0) {
    res.status(400).json({ error: "Cannot create order for free plan" });
    return;
  }

  const rzp = getRazorpay();
  if (!rzp) {
    res.status(503).json({ error: "Payment gateway not configured. Please contact support." });
    return;
  }

  try {
    const order = await rzp.orders.create({
      amount: plan.priceMonthly * 100, // paise
      currency: "INR",
      receipt: `pm_${userId}_${Date.now()}`,
    });

    // Record pending payment
    await db.insert(paymentsTable).values({
      userId,
      planId,
      planName: plan.name,
      amount: plan.priceMonthly,
      currency: "INR",
      status: "pending",
      razorpayOrderId: order.id as string,
    });

    res.json({
      orderId: order.id,
      amount: plan.priceMonthly * 100,
      currency: "INR",
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    logger.error({ err }, "Razorpay order creation failed");
    res.status(500).json({ error: "Failed to create payment order" });
  }
});

// POST /billing/verify-payment
router.post("/billing/verify-payment", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const { orderId, paymentId, signature, planId } = req.body as {
    orderId?: string;
    paymentId?: string;
    signature?: string;
    planId?: string;
  };

  if (!orderId || !paymentId || !signature || !planId) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }

  const webhookSecret = process.env.RAZORPAY_KEY_SECRET;
  if (!webhookSecret) {
    res.status(503).json({ error: "Payment verification not available" });
    return;
  }

  // Verify signature
  const expectedSignature = crypto
    .createHmac("sha256", webhookSecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  if (expectedSignature !== signature) {
    res.status(400).json({ error: "Payment verification failed — invalid signature" });
    return;
  }

  const plan = getPlan(planId);
  const renewalDate = new Date();
  renewalDate.setMonth(renewalDate.getMonth() + 1);

  // Activate subscription
  const [sub] = await db
    .update(subscriptionsTable)
    .set({
      planId,
      planName: plan.name,
      status: "active",
      hostLimit: plan.hostLimit,
      renewalDate,
    })
    .where(eq(subscriptionsTable.userId, userId))
    .returning();

  // Update user plan
  await db.update(usersTable).set({ planId }).where(eq(usersTable.clerkId, userId));

  // Mark payment as success
  await db
    .update(paymentsTable)
    .set({ status: "success", razorpayPaymentId: paymentId })
    .where(eq(paymentsTable.razorpayOrderId, orderId));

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

// GET /billing/history
router.get("/billing/history", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const payments = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.userId, userId))
    .orderBy(paymentsTable.createdAt);

  res.json(
    payments.map((p) => ({
      id: p.id,
      userId: p.userId,
      planId: p.planId,
      planName: p.planName,
      amount: p.amount,
      currency: p.currency,
      status: p.status,
      razorpayOrderId: p.razorpayOrderId,
      razorpayPaymentId: p.razorpayPaymentId,
      createdAt: p.createdAt.toISOString(),
    })),
  );
});

// POST /billing/webhook — Razorpay webhook
router.post("/billing/webhook", async (req, res): Promise<void> => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    res.status(200).json({ status: "ok" });
    return;
  }

  const signature = req.headers["x-razorpay-signature"] as string;
  const body = JSON.stringify(req.body);
  const expectedSig = crypto.createHmac("sha256", webhookSecret).update(body).digest("hex");

  if (signature !== expectedSig) {
    res.status(400).json({ error: "Invalid webhook signature" });
    return;
  }

  logger.info({ event: req.body?.event }, "Razorpay webhook received");
  res.json({ status: "ok" });
});

export default router;
