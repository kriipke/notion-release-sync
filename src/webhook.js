import crypto from "crypto";
import express from "express";
import { runSync } from "./sync.js";

function verifySignature(rawBodyBuffer, signatureHeader, verificationToken) {
  if (!verificationToken || !signatureHeader) return false;
  const expected = `sha256=${crypto
    .createHmac("sha256", verificationToken)
    .update(rawBodyBuffer)
    .digest("hex")}`;

  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(signatureHeader);
  if (expectedBuffer.length !== actualBuffer.length) return false;
  return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
}

export function createWebhookApp({ notion, config, logger }) {
  const app = express();

  app.use(express.raw({ type: "application/json", limit: "1mb" }));

  let syncInFlight = false;
  let pendingSync = false;

  async function triggerSync(reason) {
    if (syncInFlight) {
      pendingSync = true;
      logger.info(`Sync already running; queued another pass because of ${reason}.`);
      return;
    }

    syncInFlight = true;
    try {
      logger.info(`Starting sync because of ${reason}.`);
      await runSync(notion, config, logger);
    } catch (error) {
      logger.error("Webhook-triggered sync failed.", error);
    } finally {
      syncInFlight = false;
      if (pendingSync) {
        pendingSync = false;
        setImmediate(() => triggerSync("queued webhook event"));
      }
    }
  }

  app.post(config.webhook.path, async (req, res) => {
    const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from(JSON.stringify(req.body ?? {}));
    let payload = {};

    try {
      payload = rawBody.length > 0 ? JSON.parse(rawBody.toString("utf8")) : {};
    } catch (error) {
      logger.warn("Received invalid JSON webhook payload.");
      return res.status(400).json({ ok: false, error: "invalid_json" });
    }

    if (config.debug) {
      logger.debug("Webhook payload", payload);
    }

    if (payload.verification_token) {
      logger.info(
        `Received Notion webhook verification token. Save this as NOTION_WEBHOOK_VERIFICATION_TOKEN: ${payload.verification_token}`
      );
      return res.status(200).json({ ok: true, verification_token_received: true });
    }

    if (config.webhook.verificationToken) {
      const signature = req.header("X-Notion-Signature");
      const valid = verifySignature(rawBody, signature, config.webhook.verificationToken);
      if (!valid) {
        logger.warn("Rejected webhook with invalid Notion signature.");
        return res.status(401).json({ ok: false, error: "invalid_signature" });
      }
    } else {
      logger.warn("NOTION_WEBHOOK_VERIFICATION_TOKEN is empty; skipping signature verification.");
    }

    res.status(202).json({ ok: true });
    await triggerSync(payload.type ?? "notion webhook");
  });

  app.get("/healthz", (_req, res) => {
    res.status(200).json({ ok: true });
  });

  return app;
}
