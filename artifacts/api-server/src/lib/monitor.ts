import https from "https";
import http from "http";
import net from "net";
import dns from "dns/promises";
import tls from "tls";
import { db, hostsTable, checkResultsTable, incidentsTable, notificationSettingsTable } from "@workspace/db";
import { eq, and, isNull, desc } from "drizzle-orm";
import { logger } from "./logger";
import { sendOfflineAlert, sendRecoveryAlert } from "./email";

export interface CheckResultData {
  status: "online" | "offline";
  responseTimeMs?: number;
  errorMessage?: string;
}

export async function checkHost(host: {
  id: number;
  type: string;
  target: string;
  port?: number | null;
}): Promise<CheckResultData> {
  const start = Date.now();

  try {
    switch (host.type) {
      case "ping":
        return await checkPing(host.target, start);
      case "http":
      case "https":
      case "api":
        return await checkHttp(host.target, start);
      case "ssl":
        return await checkSsl(host.target, start);
      case "port":
        return await checkPort(host.target, host.port ?? 80, start);
      default:
        return await checkHttp(host.target, start);
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { status: "offline", responseTimeMs: Date.now() - start, errorMessage: msg };
  }
}

async function checkHttp(target: string, start: number): Promise<CheckResultData> {
  const url = target.startsWith("http") ? target : `https://${target}`;
  return new Promise((resolve) => {
    const protocol = url.startsWith("https") ? https : http;
    const req = protocol.get(url, { timeout: 10000 }, (res) => {
      res.resume();
      const responseTimeMs = Date.now() - start;
      if (res.statusCode && res.statusCode < 500) {
        resolve({ status: "online", responseTimeMs });
      } else {
        resolve({ status: "offline", responseTimeMs, errorMessage: `HTTP ${res.statusCode}` });
      }
    });
    req.on("error", (err) => {
      resolve({ status: "offline", responseTimeMs: Date.now() - start, errorMessage: err.message });
    });
    req.on("timeout", () => {
      req.destroy();
      resolve({ status: "offline", responseTimeMs: Date.now() - start, errorMessage: "Request timed out" });
    });
  });
}

async function checkPing(target: string, start: number): Promise<CheckResultData> {
  try {
    await dns.lookup(target);
    const responseTimeMs = Date.now() - start;
    return { status: "online", responseTimeMs };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { status: "offline", responseTimeMs: Date.now() - start, errorMessage: `DNS lookup failed: ${msg}` };
  }
}

async function checkSsl(target: string, start: number): Promise<CheckResultData> {
  const hostname = target.replace(/^https?:\/\//, "").split("/")[0];
  return new Promise((resolve) => {
    const socket = tls.connect(443, hostname, { servername: hostname, timeout: 10000 }, () => {
      const cert = socket.getPeerCertificate();
      socket.destroy();
      const responseTimeMs = Date.now() - start;
      if (cert && cert.valid_to) {
        const expires = new Date(cert.valid_to);
        const daysLeft = Math.floor((expires.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
        if (daysLeft < 0) {
          resolve({ status: "offline", responseTimeMs, errorMessage: "SSL certificate expired" });
        } else if (daysLeft < 7) {
          resolve({ status: "online", responseTimeMs });
        } else {
          resolve({ status: "online", responseTimeMs });
        }
      } else {
        resolve({ status: "offline", responseTimeMs, errorMessage: "No SSL certificate" });
      }
    });
    socket.on("error", (err) => {
      resolve({ status: "offline", responseTimeMs: Date.now() - start, errorMessage: err.message });
    });
    socket.on("timeout", () => {
      socket.destroy();
      resolve({ status: "offline", responseTimeMs: Date.now() - start, errorMessage: "SSL check timed out" });
    });
  });
}

async function checkPort(target: string, port: number, start: number): Promise<CheckResultData> {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: target, port, timeout: 10000 }, () => {
      socket.destroy();
      resolve({ status: "online", responseTimeMs: Date.now() - start });
    });
    socket.on("error", (err) => {
      resolve({ status: "offline", responseTimeMs: Date.now() - start, errorMessage: err.message });
    });
    socket.on("timeout", () => {
      socket.destroy();
      resolve({ status: "offline", responseTimeMs: Date.now() - start, errorMessage: "Port connection timed out" });
    });
  });
}

export async function runCheckForHost(hostId: number): Promise<CheckResultData> {
  const [host] = await db.select().from(hostsTable).where(eq(hostsTable.id, hostId));
  if (!host || !host.isActive) return { status: "offline", errorMessage: "Host not found or paused" };

  const result = await checkHost(host);

  // Save check result
  await db.insert(checkResultsTable).values({
    hostId: host.id,
    status: result.status,
    responseTimeMs: result.responseTimeMs,
    errorMessage: result.errorMessage,
  });

  const previousStatus = host.status;

  // Calculate uptime percent from last 100 checks
  const recentChecks = await db
    .select()
    .from(checkResultsTable)
    .where(eq(checkResultsTable.hostId, hostId))
    .orderBy(desc(checkResultsTable.checkedAt))
    .limit(100);

  const onlineCount = recentChecks.filter((c) => c.status === "online").length;
  const uptimePercent = recentChecks.length > 0 ? (onlineCount / recentChecks.length) * 100 : null;

  // Update host status
  await db
    .update(hostsTable)
    .set({
      status: result.status,
      lastCheckedAt: new Date(),
      lastResponseTimeMs: result.responseTimeMs ?? null,
      uptimePercent,
    })
    .where(eq(hostsTable.id, hostId));

  // Handle incident creation/resolution
  if (result.status === "offline" && previousStatus !== "offline") {
    await db.insert(incidentsTable).values({
      hostId: host.id,
      status: "open",
      startedAt: new Date(),
      errorMessage: result.errorMessage,
    });

    // Send alert
    const settings = await db
      .select()
      .from(notificationSettingsTable)
      .where(eq(notificationSettingsTable.userId, host.userId))
      .limit(1);

    const alertEmail = settings[0]?.alertOnOffline
      ? (settings[0]?.alertEmail ?? host.alertEmail)
      : null;

    if (alertEmail && settings[0]?.emailAlerts) {
      await sendOfflineAlert({
        toEmail: alertEmail,
        hostName: host.name,
        target: host.target,
        errorMessage: result.errorMessage,
      });
    }
  } else if (result.status === "online" && previousStatus === "offline") {
    // Resolve open incidents
    const [openIncident] = await db
      .select()
      .from(incidentsTable)
      .where(and(eq(incidentsTable.hostId, hostId), eq(incidentsTable.status, "open"), isNull(incidentsTable.resolvedAt)))
      .orderBy(desc(incidentsTable.startedAt))
      .limit(1);

    if (openIncident) {
      const durationSeconds = Math.round((Date.now() - openIncident.startedAt.getTime()) / 1000);
      await db
        .update(incidentsTable)
        .set({ status: "resolved", resolvedAt: new Date(), durationSeconds })
        .where(eq(incidentsTable.id, openIncident.id));

      // Send recovery alert
      const settings = await db
        .select()
        .from(notificationSettingsTable)
        .where(eq(notificationSettingsTable.userId, host.userId))
        .limit(1);

      const alertEmail = settings[0]?.alertOnRecovery
        ? (settings[0]?.alertEmail ?? host.alertEmail)
        : null;

      if (alertEmail && settings[0]?.emailAlerts) {
        await sendRecoveryAlert({
          toEmail: alertEmail,
          hostName: host.name,
          target: host.target,
          durationSeconds,
        });
      }
    }
  }

  return result;
}

// Monitoring scheduler — runs in-process for simplicity
let monitorInterval: NodeJS.Timeout | null = null;

export function startMonitoringScheduler() {
  if (monitorInterval) return;

  // Run every 30 seconds, check hosts whose interval has elapsed
  monitorInterval = setInterval(async () => {
    try {
      const hosts = await db
        .select()
        .from(hostsTable)
        .where(eq(hostsTable.isActive, true));

      for (const host of hosts) {
        const lastChecked = host.lastCheckedAt ? host.lastCheckedAt.getTime() : 0;
        const elapsed = (Date.now() - lastChecked) / 1000;

        if (elapsed >= host.checkIntervalSeconds) {
          runCheckForHost(host.id).catch((err) =>
            logger.error({ err, hostId: host.id }, "Monitor check failed"),
          );
        }
      }
    } catch (err) {
      logger.error({ err }, "Monitoring scheduler error");
    }
  }, 30_000);

  logger.info("Monitoring scheduler started");
}

export function stopMonitoringScheduler() {
  if (monitorInterval) {
    clearInterval(monitorInterval);
    monitorInterval = null;
  }
}
