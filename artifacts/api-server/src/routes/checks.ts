import { Router, type IRouter } from "express";
import { db, checkResultsTable, hostsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import { requireAuth, getUserId } from "../middlewares/auth";

const router: IRouter = Router();

// GET /checks?hostId=N&limit=50
router.get("/checks", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const hostId = Number(req.query.hostId);
  const limit = Math.min(Number(req.query.limit) || 50, 200);

  if (!hostId || isNaN(hostId)) {
    res.status(400).json({ error: "hostId is required" });
    return;
  }

  // Verify ownership
  const [host] = await db
    .select()
    .from(hostsTable)
    .where(and(eq(hostsTable.id, hostId), eq(hostsTable.userId, userId)));

  if (!host) {
    res.status(404).json({ error: "Host not found" });
    return;
  }

  const checks = await db
    .select()
    .from(checkResultsTable)
    .where(eq(checkResultsTable.hostId, hostId))
    .orderBy(desc(checkResultsTable.checkedAt))
    .limit(limit);

  res.json(
    checks.map((c) => ({
      id: c.id,
      hostId: c.hostId,
      status: c.status,
      responseTimeMs: c.responseTimeMs,
      errorMessage: c.errorMessage,
      checkedAt: c.checkedAt.toISOString(),
    })),
  );
});

export default router;
