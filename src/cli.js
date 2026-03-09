import { loadConfig } from "./config.js";
import { createLogger } from "./logger.js";
import { createNotionClient } from "./notion-client.js";
import { runSync } from "./sync.js";
import { createWebhookApp } from "./webhook.js";
import { safeRetrieveDataSource } from "./notion-client.js";

async function runDoctor(notion, config, logger) {
  const catalog = await safeRetrieveDataSource(notion, config.catalog.dataSourceId);
  const calendar = await safeRetrieveDataSource(notion, config.calendar.dataSourceId);

  logger.info("Catalog properties:");
  for (const [name, property] of Object.entries(catalog.properties ?? {})) {
    console.log(`  - ${name} (${property.type})`);
  }

  logger.info("Release Calendar properties:");
  for (const [name, property] of Object.entries(calendar.properties ?? {})) {
    console.log(`  - ${name} (${property.type})`);
  }
}

async function main() {
  const config = loadConfig();
  const logger = createLogger(config.debug);
  const notion = createNotionClient(config);
  const command = process.argv[2] ?? "sync";

  if (command === "doctor") {
    await runDoctor(notion, config, logger);
    return;
  }

  if (command === "sync") {
    await runSync(notion, config, logger);
    return;
  }

  if (command === "webhook") {
    const app = createWebhookApp({ notion, config, logger });
    app.listen(config.webhook.port, () => {
      logger.info(`Webhook server listening on port ${config.webhook.port}`);
      logger.info(`POST ${config.webhook.path}`);
    });
    return;
  }

  throw new Error(`Unknown command: ${command}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
