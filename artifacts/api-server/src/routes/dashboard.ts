import { Router, type IRouter } from "express";
import { db, hostsTable, incidentsTable, checkResultsTable, subscriptionsTable } from "@workspace/db";
import { eq, and, desc, gte, inArray, sql } from "drizzle-orm";
import { requireAuth, getUserId } from "../middlewares/auth";

const router: IRouter = Router();

// GET /dashboard/summary
router.get("/dashboard/summary", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);

  const [hosts, sub] = await Promise.all([
    db.select().from(hostsTable).where(eq(hostsTable.userId, userId)),
    db.select().from(subscriptionsTable).where(eq(subscriptionsTable.userId, userId)).limit(1),
  ]);

  const totalHosts = hosts.length;
  const onlineHosts = hosts.filter((h) => h.status === "online").length;
  const offlineHosts = hosts.filter((h) => h.status === "offline").length;
  const unknownHosts = hosts.filter((h) => h.status === "unknown").length;

  const hostIds = hosts.map((h) => h.id);
  let activeIncidents = 0;
  let avgResponseTimeMs: number | null = null;

  if (hostIds.length > 0) {
    const openIncidents = await db
      .select()
      .from(incidentsTable)
      .where(and(inArray(incidentsTable.hostId, hostIds), eq(incidentsTable.status, "open")));
    activeIncidents = openIncidents.length;

    const responseTimes = hosts
      .map((h) => h.lastResponseTimeMs)
      .filter((t): t is number => t !== null && t !== undefined);
    avgResponseTimeMs =
      responseTimes.length > 0
        ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
        : null;
  }

  const subscription = sub[0];
  res.json({
    totalHosts,
    onlineHosts,
    offlineHosts,
    unknownHosts,
    activeIncidents,
    avgResponseTimeMs,
    plan: subscription?.planId ?? "free",
    hostLimit: subscription?.hostLimit ?? 10,
    hostUsage: totalHosts,
  });
});

// GET /dashboard/uptime-chart
router.get("/dashboard/uptime-chart", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const hostId = req.query.hostId ? Number(req.query.hostId) : null;

  const userHosts = await db.select().from(hostsTable).where(eq(hostsTable.userId, userId));
  const hostIds = hostId
    ? userHosts.filter((h) => h.id === hostId).map((h) => h.id)
    : userHosts.map((h) => h.id);

  if (hostIds.length === 0) {
    res.json([]);
    return;
  }

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const checks = await db
    .select()
    .from(checkResultsTable)
    .where(and(inArray(checkResultsTable.hostId, hostIds), gte(checkResultsTable.checkedAt, since)));

  // Group by hour
  const byHour: Record<string, { online: number; total: number }> = {};
  for (const check of checks) {
    const hour = new Date(check.checkedAt);
    hour.setMinutes(0, 0, 0);
    const key = hour.toISOString();
    if (!byHour[key]) byHour[key] = { online: 0, total: 0 };
    byHour[key].total++;
    if (check.status === "online") byHour[key].online++;
  }

  const result = Object.entries(byHour)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([hour, data]) => ({
      hour,
      onlineCount: data.online,
      totalCount: data.total,
    }));

  res.json(result);
});

// GET /dashboard/response-times
router.get("/dashboard/response-times", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);

  const hosts = await db.select().from(hostsTable).where(eq(hostsTable.userId, userId));
  if (hosts.length === 0) {
    res.json([]);
    return;
  }

  const hostIds = hosts.map((h) => h.id);
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const checks = await db
    .select()
    .from(checkResultsTable)
    .where(
      and(
        inArray(checkResultsTable.hostId, hostIds),
        gte(checkResultsTable.checkedAt, since),
        eq(checkResultsTable.status, "online"),
      ),
    );

  const byHost: Record<number, number[]> = {};
  for (const c of checks) {
    if (c.responseTimeMs !== null && c.responseTimeMs !== undefined) {
      if (!byHost[c.hostId]) byHost[c.hostId] = [];
      byHost[c.hostId].push(c.responseTimeMs);
    }
  }

  const result = hosts.map((h) => {
    const times = byHost[h.id] ?? [];
    const avg = times.length > 0 ? times.reduce((a, b) => a + b, 0) / times.length : null;
    const sorted = [...times].sort((a, b) => a - b);
    const p95 = sorted.length > 0 ? sorted[Math.floor(sorted.length * 0.95)] : null;
    return {
      hostId: h.id,
      hostName: h.name,
      avgResponseTimeMs: avg,
      p95ResponseTimeMs: p95 ?? null,
    };
  });

  res.json(result);
});

// GET /dashboard/recent-incidents
router.get("/dashboard/recent-incidents", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);

  const userHosts = await db.select().from(hostsTable).where(eq(hostsTable.userId, userId));
  if (userHosts.length === 0) {
    res.json([]);
    return;
  }

  const hostIds = userHosts.map((h) => h.id);
  const incidents = await db
    .select()
    .from(incidentsTable)
    .where(inArray(incidentsTable.hostId, hostIds))
    .orderBy(desc(incidentsTable.startedAt))
    .limit(10);

  const hostMap = Object.fromEntries(userHosts.map((h) => [h.id, h.name]));
  res.json(
    incidents.map((i) => ({
      id: i.id,
      hostId: i.hostId,
      hostName: hostMap[i.hostId] ?? "Unknown",
      status: i.status,
      startedAt: i.startedAt.toISOString(),
      resolvedAt: i.resolvedAt?.toISOString() ?? null,
      durationSeconds: i.durationSeconds,
      errorMessage: i.errorMessage,
    })),
  );
});

export default router;
