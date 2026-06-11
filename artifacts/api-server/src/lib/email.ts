import { Resend } from "resend";
import { logger } from "./logger";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const FROM = process.env.RESEND_FROM_EMAIL ?? "alerts@pingmonitor.app";

export async function sendOfflineAlert(opts: {
  toEmail: string;
  hostName: string;
  target: string;
  errorMessage?: string | null;
}) {
  if (!resend) {
    logger.warn("RESEND_API_KEY not set — skipping offline alert email");
    return;
  }
  try {
    await resend.emails.send({
      from: FROM,
      to: opts.toEmail,
      subject: `[ALERT] ${opts.hostName} is OFFLINE`,
      html: `
        <div style="font-family: monospace; background: #0f172a; color: #e2e8f0; padding: 24px; border-radius: 8px;">
          <h2 style="color: #ef4444; margin: 0 0 16px;">Host Offline Alert</h2>
          <p><strong>Host:</strong> ${opts.hostName}</p>
          <p><strong>Target:</strong> ${opts.target}</p>
          ${opts.errorMessage ? `<p><strong>Error:</strong> ${opts.errorMessage}</p>` : ""}
          <p style="color: #94a3b8; margin-top: 24px; font-size: 12px;">Ping Monitor — Infrastructure Monitoring</p>
        </div>
      `,
    });
  } catch (err) {
    logger.error({ err }, "Failed to send offline alert email");
  }
}

export async function sendRecoveryAlert(opts: {
  toEmail: string;
  hostName: string;
  target: string;
  durationSeconds?: number | null;
}) {
  if (!resend) {
    logger.warn("RESEND_API_KEY not set — skipping recovery alert email");
    return;
  }
  const duration = opts.durationSeconds
    ? `(was offline for ${Math.round(opts.durationSeconds / 60)} minutes)`
    : "";
  try {
    await resend.emails.send({
      from: FROM,
      to: opts.toEmail,
      subject: `[RESOLVED] ${opts.hostName} is back ONLINE`,
      html: `
        <div style="font-family: monospace; background: #0f172a; color: #e2e8f0; padding: 24px; border-radius: 8px;">
          <h2 style="color: #22c55e; margin: 0 0 16px;">Host Recovery Alert</h2>
          <p><strong>Host:</strong> ${opts.hostName}</p>
          <p><strong>Target:</strong> ${opts.target}</p>
          <p>${duration}</p>
          <p style="color: #94a3b8; margin-top: 24px; font-size: 12px;">Ping Monitor — Infrastructure Monitoring</p>
        </div>
      `,
    });
  } catch (err) {
    logger.error({ err }, "Failed to send recovery alert email");
  }
}

export async function sendWelcomeEmail(opts: { toEmail: string; name?: string | null }) {
  if (!resend) return;
  try {
    await resend.emails.send({
      from: FROM,
      to: opts.toEmail,
      subject: "Welcome to Ping Monitor",
      html: `
        <div style="font-family: monospace; background: #0f172a; color: #e2e8f0; padding: 24px; border-radius: 8px;">
          <h2 style="color: #3b82f6; margin: 0 0 16px;">Welcome to Ping Monitor${opts.name ? `, ${opts.name}` : ""}!</h2>
          <p>You're all set to start monitoring your infrastructure.</p>
          <p>Add your first host and Ping Monitor will notify you the moment anything goes down.</p>
          <p style="color: #94a3b8; margin-top: 24px; font-size: 12px;">Ping Monitor — Infrastructure Monitoring</p>
        </div>
      `,
    });
  } catch (err) {
    logger.error({ err }, "Failed to send welcome email");
  }
}
