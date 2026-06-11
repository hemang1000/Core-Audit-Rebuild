import { Router, type IRouter } from "express";
import { db, hostsTable, subscriptionsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth, getUserId } from "../middlewares/auth";
import { runCheckForHost } from "../lib/monitor";
import { CreateHostBody, UpdateHostBody, GetHostParams, UpdateHostParams, DeleteHostParams, TriggerHostPingParams } from "@workspace/api-zod";

const router: IRouter = Router();

function formatHost(h: typeof hostsTable.$inferSelect) {
  return {
    id: h.id,
    userId: h.userId,
    name: h.name,
    type: h.type,
    target: h.target,
    port: h.port,
    status: h.status,
    lastCheckedAt: h.lastCheckedAt?.toISOString() ?? null,
    lastResponseTimeMs: h.lastResponseTimeMs,
    uptimePercent: h.uptimePercent,
    checkIntervalSeconds: h.checkIntervalSeconds,
    alertEmail: h.alertEmail,
    isActive: h.isActive,
    tags: h.tags,
    createdAt: h.createdAt.toISOString(),
    updatedAt: h.updatedAt.toISOString(),
  };
}

// GET /hosts
router.get("/hosts", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const hosts = await db
    .select()
    .from(hostsTable)
    .where(eq(hostsTable.userId, userId))
    .orderBy(desc(hostsTable.createdAt));
  res.json(hosts.map(formatHost));
});

// POST /hosts
router.post("/hosts", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);

  const parsed = CreateHostBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Check host limit
  const [sub] = await db.select().from(subscriptionsTable).where(eq(subscriptionsTable.userId, userId));
  const limit = sub?.hostLimit ?? 10;
  const currentHosts = await db.select().from(hostsTable).where(eq(hostsTable.userId, userId));

  if (currentHosts.length >= limit) {
    res.status(403).json({ error: `Host limit reached for your plan (${limit} hosts). Upgrade to add more.` });
    return;
  }

  const [host] = await db
    .insert(hostsTable)
    .values({
      userId,
      name: parsed.data.name,
      type: parsed.data.type,
      target: parsed.data.target,
      port: parsed.data.port ?? null,
      checkIntervalSeconds: parsed.data.checkIntervalSeconds ?? 60,
      alertEmail: parsed.data.alertEmail ?? null,
      tags: parsed.data.tags ?? null,
      status: "unknown",
    })
    .returning();

  res.status(201).json(formatHost(host));
});

// GET /hosts/:id
router.get("/hosts/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const params = GetHostParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid host ID" });
    return;
  }

  const [host] = await db
    .select()
    .from(hostsTable)
    .where(and(eq(hostsTable.id, params.data.id), eq(hostsTable.userId, userId)));

  if (!host) {
    res.status(404).json({ error: "Host not found" });
    return;
  }

  res.json(formatHost(host));
});

// PATCH /hosts/:id
router.patch("/hosts/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const params = UpdateHostParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid host ID" });
    return;
  }

  const parsed = UpdateHostBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [host] = await db
    .update(hostsTable)
    .set({
      ...parsed.data,
      port: parsed.data.port ?? undefined,
    })
    .where(and(eq(hostsTable.id, params.data.id), eq(hostsTable.userId, userId)))
    .returning();

  if (!host) {
    res.status(404).json({ error: "Host not found" });
    return;
  }

  res.json(formatHost(host));
});

// DELETE /hosts/:id
router.delete("/hosts/:id", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const params = DeleteHostParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid host ID" });
    return;
  }

  await db
    .delete(hostsTable)
    .where(and(eq(hostsTable.id, params.data.id), eq(hostsTable.userId, userId)));

  res.status(204).send();
});

// POST /hosts/:id/ping
router.post("/hosts/:id/ping", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const params = TriggerHostPingParams.safeParse({ id: Number(req.params.id) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid host ID" });
    return;
  }

  const [host] = await db
    .select()
    .from(hostsTable)
    .where(and(eq(hostsTable.id, params.data.id), eq(hostsTable.userId, userId)));

  if (!host) {
    res.status(404).json({ error: "Host not found" });
    return;
  }

  const result = await runCheckForHost(host.id);
  res.json({
    id: 0,
    hostId: host.id,
    status: result.status,
    responseTimeMs: result.responseTimeMs ?? null,
    errorMessage: result.errorMessage ?? null,
    checkedAt: new Date().toISOString(),
  });
});

export default router;
