import { Router, type IRouter } from "express";
import { db, incidentsTable, hostsTable } from "@workspace/db";
import { eq, and, desc, inArray } from "drizzle-orm";
import { requireAuth, getUserId } from "../middlewares/auth";

const router: IRouter = Router();

function formatIncident(i: typeof incidentsTable.$inferSelect, hostName: string) {
  return {
    id: i.id,
    hostId: i.hostId,
    hostName,
    status: i.status,
    startedAt: i.startedAt.toISOString(),
    resolvedAt: i.resolvedAt?.toISOString() ?? null,
    durationSeconds: i.durationSeconds,
    errorMessage: i.errorMessage,
  };
}

// GET /incidents
router.get("/incidents", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const hostIdFilter = req.query.hostId ? Number(req.query.hostId) : null;
  const statusFilter = req.query.status as string | undefined;

  // Get user's hosts
  const userHosts = await db.select().from(hostsTable).where(eq(hostsTable.userId, userId));
  if (userHosts.length === 0) {
    res.json([]);
    return;
  }

  const hostIds = hostIdFilter
    ? userHosts.filter((h) => h.id === hostIdFilter).map((h) => h.id)
    : userHosts.map((h) => h.id);

  if (hostIds.length === 0) {
    res.json([]);
    return;
  }

  let incidents = await db
    .select()
    .from(incidentsTable)
    .where(inArray(incidentsTable.hostId, hostIds))
    .orderBy(desc(incidentsTable.startedAt))
    .limit(100);

  if (statusFilter && (statusFilter === "open" || statusFilter === "resolved")) {
    incidents = incidents.filter((i) => i.status === statusFilter);
  }

  const hostMap = Object.fromEntries(userHosts.map((h) => [h.id, h.name]));
  res.json(incidents.map((i) => formatIncident(i, hostMap[i.hostId] ?? "Unknown")));
});

// POST /incidents/:id/resolve
router.post("/incidents/:id/resolve", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const id = Number(req.params.id);

  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid incident ID" });
    return;
  }

  const [incident] = await db.select().from(incidentsTable).where(eq(incidentsTable.id, id));
  if (!incident) {
    res.status(404).json({ error: "Incident not found" });
    return;
  }

  // Verify ownership
  const [host] = await db
    .select()
    .from(hostsTable)
    .where(and(eq(hostsTable.id, incident.hostId), eq(hostsTable.userId, userId)));

  if (!host) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const durationSeconds = incident.resolvedAt
    ? incident.durationSeconds
    : Math.round((Date.now() - incident.startedAt.getTime()) / 1000);

  const [updated] = await db
    .update(incidentsTable)
    .set({ status: "resolved", resolvedAt: new Date(), durationSeconds })
    .where(eq(incidentsTable.id, id))
    .returning();

  res.json(formatIncident(updated, host.name));
});

export default router;
