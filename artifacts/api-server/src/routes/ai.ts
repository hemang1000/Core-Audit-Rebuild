import { Router, type IRouter } from "express";
import { db, hostsTable, incidentsTable } from "@workspace/db";
import { eq, and, desc, inArray } from "drizzle-orm";
import { requireAuth, getUserId } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router: IRouter = Router();

// POST /ai/query
router.post("/ai/query", requireAuth, async (req, res): Promise<void> => {
  const userId = getUserId(req);
  const { question } = req.body as { question?: string };

  if (!question || question.trim().length === 0) {
    res.status(400).json({ error: "Question is required" });
    return;
  }

  // Gather context
  const hosts = await db.select().from(hostsTable).where(eq(hostsTable.userId, userId));
  const hostIds = hosts.map((h) => h.id);

  let incidents: typeof incidentsTable.$inferSelect[] = [];
  if (hostIds.length > 0) {
    incidents = await db
      .select()
      .from(incidentsTable)
      .where(inArray(incidentsTable.hostId, hostIds))
      .orderBy(desc(incidentsTable.startedAt))
      .limit(20);
  }

  const onlineHosts = hosts.filter((h) => h.status === "online").map((h) => h.name);
  const offlineHosts = hosts.filter((h) => h.status === "offline").map((h) => h.name);
  const openIncidents = incidents.filter((i) => i.status === "open");

  const hostMap = Object.fromEntries(hosts.map((h) => [h.id, h.name]));

  // Rule-based AI responses
  const q = question.toLowerCase();
  let answer = "";
  const relatedHosts: string[] = [];

  if (q.includes("offline") || q.includes("down") || q.includes("not working")) {
    if (offlineHosts.length === 0) {
      answer = "All your monitored hosts are currently online. No hosts are offline.";
    } else {
      answer = `The following hosts are currently offline: ${offlineHosts.join(", ")}. `;
      if (openIncidents.length > 0) {
        const latest = openIncidents[0];
        const hostName = hostMap[latest.hostId] ?? "Unknown";
        const duration = Math.round((Date.now() - latest.startedAt.getTime()) / 60000);
        answer += `The most recent incident is ${hostName}, which has been offline for approximately ${duration} minutes. `;
        if (latest.errorMessage) answer += `Error: ${latest.errorMessage}`;
      }
      relatedHosts.push(...offlineHosts);
    }
  } else if (q.includes("uptime") || q.includes("availability")) {
    if (hosts.length === 0) {
      answer = "You have no monitored hosts yet. Add hosts to start tracking uptime.";
    } else {
      const uptimeData = hosts
        .filter((h) => h.uptimePercent !== null)
        .sort((a, b) => (a.uptimePercent ?? 0) - (b.uptimePercent ?? 0));

      if (uptimeData.length === 0) {
        answer = "No uptime data available yet. Hosts will start collecting data as checks run.";
      } else {
        const worst = uptimeData[0];
        const best = uptimeData[uptimeData.length - 1];
        answer = `Your highest uptime host is ${best.name} at ${best.uptimePercent?.toFixed(2)}%. `;
        if (worst.name !== best.name) {
          answer += `Your lowest uptime host is ${worst.name} at ${worst.uptimePercent?.toFixed(2)}%.`;
          relatedHosts.push(worst.name);
        }
      }
    }
  } else if (q.includes("incident") || q.includes("outage")) {
    if (incidents.length === 0) {
      answer = "No incidents recorded. Your infrastructure appears healthy.";
    } else {
      const openCount = openIncidents.length;
      const recentHost = incidents[0] ? hostMap[incidents[0].hostId] : "Unknown";
      answer = `You have ${openCount} open incident(s) and ${incidents.length} total incidents. `;
      answer += `Most recent: ${recentHost} — started ${new Date(incidents[0].startedAt).toLocaleString()}.`;
      relatedHosts.push(recentHost);
    }
  } else if (q.includes("response time") || q.includes("slow") || q.includes("latency")) {
    const slowHosts = hosts
      .filter((h) => h.lastResponseTimeMs !== null && (h.lastResponseTimeMs ?? 0) > 1000)
      .sort((a, b) => (b.lastResponseTimeMs ?? 0) - (a.lastResponseTimeMs ?? 0));

    if (slowHosts.length === 0) {
      answer = "All your hosts are responding within normal response times (under 1 second).";
    } else {
      answer = `The following hosts have high response times: ${slowHosts.map((h) => `${h.name} (${h.lastResponseTimeMs}ms)`).join(", ")}.`;
      relatedHosts.push(...slowHosts.map((h) => h.name));
    }
  } else if (q.includes("summary") || q.includes("status") || q.includes("overview")) {
    const total = hosts.length;
    const online = onlineHosts.length;
    const offline = offlineHosts.length;
    answer = `You have ${total} monitored hosts. ${online} are online and ${offline} are offline. `;
    if (openIncidents.length > 0) {
      answer += `There are ${openIncidents.length} active incident(s) requiring attention.`;
    } else {
      answer += "No active incidents.";
    }
  } else {
    answer =
      "I can help you understand your infrastructure status. Try asking: 'Which hosts are offline?', 'What is my uptime?', 'Are there any active incidents?', or 'Which hosts have slow response times?'";
  }

  res.json({ answer, relatedHosts });
});

export default router;
