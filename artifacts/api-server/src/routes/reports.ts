import { Router, type IRouter } from "express";
import { db, hostsTable, checkResultsTable, incidentsTable } from "@workspace/db";
import { eq, and, gte, lte, inArray, desc } from "drizzle-orm";
import { requireAuth, getUserId } from "../middlewares/auth";

const router: IRouter = Router();

// POST /reports/generate
router.post("/reports/generate", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const { type, period, hostId, format } = req.body as {
    type?: string;
    period?: string;
    hostId?: number | null;
    format?: string;
  };

  if (!type || !period) {
    res.status(400).json({ error: "type and period are required" });
    return;
  }

  const now = new Date();
  let since: Date;

  switch (type) {
    case "daily":
      since = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      break;
    case "weekly":
      since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case "monthly":
      since = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    default:
      res.status(400).json({ error: "Invalid report type" });
      return;
  }

  const userHosts = await db.select().from(hostsTable).where(eq(hostsTable.userId, userId));
  const filteredHosts = hostId ? userHosts.filter((h) => h.id === hostId) : userHosts;
  const hostIds = filteredHosts.map((h) => h.id);

  if (hostIds.length === 0) {
    res.json({
      type,
      period,
      generatedAt: now.toISOString(),
      summary: { totalHosts: 0, onlineHosts: 0, offlineHosts: 0, totalChecks: 0, totalIncidents: 0 },
      rows: [],
    });
    return;
  }

  const [checks, incidents] = await Promise.all([
    db
      .select()
      .from(checkResultsTable)
      .where(and(inArray(checkResultsTable.hostId, hostIds), gte(checkResultsTable.checkedAt, since))),
    db
      .select()
      .from(incidentsTable)
      .where(and(inArray(incidentsTable.hostId, hostIds), gte(incidentsTable.startedAt, since))),
  ]);

  const onlineChecks = checks.filter((c) => c.status === "online").length;
  const totalChecks = checks.length;
  const avgUptime = totalChecks > 0 ? (onlineChecks / totalChecks) * 100 : 0;

  const rows = filteredHosts.map((host) => {
    const hostChecks = checks.filter((c) => c.hostId === host.id);
    const hostOnline = hostChecks.filter((c) => c.status === "online").length;
    const hostIncidents = incidents.filter((i) => i.hostId === host.id);
    const avgResponse =
      hostChecks.length > 0
        ? hostChecks
            .filter((c) => c.responseTimeMs !== null)
            .reduce((sum, c) => sum + (c.responseTimeMs ?? 0), 0) /
          Math.max(1, hostChecks.filter((c) => c.responseTimeMs !== null).length)
        : 0;

    return {
      hostId: host.id,
      hostName: host.name,
      target: host.target,
      type: host.type,
      totalChecks: hostChecks.length,
      onlineChecks: hostOnline,
      uptimePercent: hostChecks.length > 0 ? (hostOnline / hostChecks.length) * 100 : 0,
      avgResponseTimeMs: Math.round(avgResponse),
      incidentCount: hostIncidents.length,
    };
  });

  res.json({
    type,
    period,
    generatedAt: now.toISOString(),
    summary: {
      totalHosts: filteredHosts.length,
      onlineHosts: filteredHosts.filter((h) => h.status === "online").length,
      offlineHosts: filteredHosts.filter((h) => h.status === "offline").length,
      totalChecks,
      totalIncidents: incidents.length,
      avgUptimePercent: avgUptime.toFixed(2),
    },
    rows,
  });
});

export default router;
