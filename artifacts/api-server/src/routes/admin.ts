import { Router, type IRouter } from "express";
import { db, usersTable, hostsTable, incidentsTable, subscriptionsTable, paymentsTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAuth, getUserId } from "../middlewares/auth";

const router: IRouter = Router();

async function assertAdmin(userId: string): Promise<boolean> {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.clerkId, userId));
  return user?.role === "admin";
}

// GET /admin/users
router.get("/admin/users", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  if (!(await assertAdmin(userId))) {
    res.status(403).json({ error: "Admin access required" });
    return;
  }

  const users = await db.select().from(usersTable).orderBy(usersTable.createdAt);
  const hostCounts = await db
    .select({ userId: hostsTable.userId, count: sql<number>`count(*)::int` })
    .from(hostsTable)
    .groupBy(hostsTable.userId);

  const countMap = Object.fromEntries(hostCounts.map((h) => [h.userId, h.count]));

  res.json(
    users.map((u) => ({
      clerkId: u.clerkId,
      email: u.email,
      displayName: u.displayName,
      planId: u.planId,
      hostCount: countMap[u.clerkId] ?? 0,
      isSuspended: u.isSuspended,
      createdAt: u.createdAt.toISOString(),
    })),
  );
});

// POST /admin/users/:id/suspend
router.post("/admin/users/:id/suspend", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  if (!(await assertAdmin(userId))) {
    res.status(403).json({ error: "Admin access required" });
    return;
  }

  const targetId = String(req.params.id);
  const [updated] = await db
    .update(usersTable)
    .set({ isSuspended: true })
    .where(eq(usersTable.clerkId, targetId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const hosts = await db.select().from(hostsTable).where(eq(hostsTable.userId, targetId));
  res.json({
    clerkId: updated.clerkId,
    email: updated.email,
    displayName: updated.displayName,
    planId: updated.planId,
    hostCount: hosts.length,
    isSuspended: updated.isSuspended,
    createdAt: updated.createdAt.toISOString(),
  });
});

// GET /admin/stats
router.get("/admin/stats", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  if (!(await assertAdmin(userId))) {
    res.status(403).json({ error: "Admin access required" });
    return;
  }

  const [userCount, hostCount, incidentCount, subCount, revenueResult] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(usersTable),
    db.select({ count: sql<number>`count(*)::int` }).from(hostsTable),
    db.select({ count: sql<number>`count(*)::int` }).from(incidentsTable),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(subscriptionsTable)
      .where(eq(subscriptionsTable.status, "active")),
    db
      .select({ total: sql<number>`coalesce(sum(amount), 0)::int` })
      .from(paymentsTable)
      .where(eq(paymentsTable.status, "success")),
  ]);

  res.json({
    totalUsers: userCount[0]?.count ?? 0,
    totalHosts: hostCount[0]?.count ?? 0,
    totalIncidents: incidentCount[0]?.count ?? 0,
    activeSubscriptions: subCount[0]?.count ?? 0,
    revenueThisMonth: revenueResult[0]?.total ?? 0,
  });
});

export default router;
