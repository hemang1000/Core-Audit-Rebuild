import { Router, type IRouter } from "express";
import { db, usersTable, subscriptionsTable, notificationSettingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, getUserId } from "../middlewares/auth";
import { logger } from "../lib/logger";
import { getPlan } from "../lib/plans";
import { sendWelcomeEmail } from "../lib/email";

const router: IRouter = Router();

// GET /users/me — JIT provision on first visit
router.get("/users/me", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const auth = (req as any).auth;

  let [user] = await db.select().from(usersTable).where(eq(usersTable.clerkId, userId));

  if (!user) {
    // JIT provision
    const email = auth?.sessionClaims?.email as string ?? "";
    const displayName = auth?.sessionClaims?.name as string ?? null;

    [user] = await db
      .insert(usersTable)
      .values({ clerkId: userId, email, displayName, role: "user", planId: "free" })
      .returning();

    // Provision default subscription
    await db
      .insert(subscriptionsTable)
      .values({
        userId,
        planId: "free",
        planName: "Free",
        status: "active",
        hostLimit: 10,
      })
      .onConflictDoNothing();

    // Provision default notification settings
    await db
      .insert(notificationSettingsTable)
      .values({ userId, emailAlerts: true, alertOnOffline: true, alertOnRecovery: true })
      .onConflictDoNothing();

    // Welcome email (non-blocking)
    if (email) sendWelcomeEmail({ toEmail: email, name: displayName }).catch(() => {});

    req.log.info({ userId }, "JIT user provisioned");
  }

  res.json({
    clerkId: user.clerkId,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    planId: user.planId,
    isSuspended: user.isSuspended,
    createdAt: user.createdAt.toISOString(),
  });
});

// PATCH /users/me
router.patch("/users/me", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const { displayName } = req.body as { displayName?: string };

  const [updated] = await db
    .update(usersTable)
    .set({ displayName: displayName ?? null })
    .where(eq(usersTable.clerkId, userId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json({
    clerkId: updated.clerkId,
    email: updated.email,
    displayName: updated.displayName,
    role: updated.role,
    planId: updated.planId,
    isSuspended: updated.isSuspended,
    createdAt: updated.createdAt.toISOString(),
  });
});

// GET /users/me/notification-settings
router.get("/users/me/notification-settings", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);

  let [settings] = await db
    .select()
    .from(notificationSettingsTable)
    .where(eq(notificationSettingsTable.userId, userId));

  if (!settings) {
    [settings] = await db
      .insert(notificationSettingsTable)
      .values({ userId, emailAlerts: true, alertOnOffline: true, alertOnRecovery: true })
      .returning();
  }

  res.json({
    userId: settings.userId,
    emailAlerts: settings.emailAlerts,
    alertOnOffline: settings.alertOnOffline,
    alertOnRecovery: settings.alertOnRecovery,
    alertEmail: settings.alertEmail,
  });
});

// PATCH /users/me/notification-settings
router.patch("/users/me/notification-settings", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const { emailAlerts, alertOnOffline, alertOnRecovery, alertEmail } = req.body as {
    emailAlerts?: boolean;
    alertOnOffline?: boolean;
    alertOnRecovery?: boolean;
    alertEmail?: string | null;
  };

  const [settings] = await db
    .update(notificationSettingsTable)
    .set({
      ...(emailAlerts !== undefined && { emailAlerts }),
      ...(alertOnOffline !== undefined && { alertOnOffline }),
      ...(alertOnRecovery !== undefined && { alertOnRecovery }),
      ...(alertEmail !== undefined && { alertEmail }),
    })
    .where(eq(notificationSettingsTable.userId, userId))
    .returning();

  if (!settings) {
    res.status(404).json({ error: "Settings not found" });
    return;
  }

  res.json({
    userId: settings.userId,
    emailAlerts: settings.emailAlerts,
    alertOnOffline: settings.alertOnOffline,
    alertOnRecovery: settings.alertOnRecovery,
    alertEmail: settings.alertEmail,
  });
});

export default router;
