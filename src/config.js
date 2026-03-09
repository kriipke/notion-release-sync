import dotenv from "dotenv";

dotenv.config();

function env(name, fallback = undefined) {
  const value = process.env[name];
  if (value === undefined || value === "") {
    if (fallback !== undefined) return fallback;
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function booleanEnv(name, fallback = false) {
  const value = process.env[name];
  if (value === undefined || value === "") return fallback;
  return ["1", "true", "yes", "on"].includes(value.toLowerCase());
}

export function loadConfig() {
  return {
    notionApiKey: env("NOTION_API_KEY"),
    notionVersion: env("NOTION_VERSION", "2025-09-03"),
    debug: booleanEnv("DEBUG", false),
    catalog: {
      dataSourceId: env("CATALOG_DATA_SOURCE_ID"),
      titleProperty: env("CATALOG_TITLE_PROPERTY", "Product Name"),
      releaseDateProperty: env("CATALOG_RELEASE_DATE_PROPERTY", "Release Date"),
      catalogNumberProperty: env("CATALOG_NUMBER_PROPERTY", "Catalog Number"),
      primaryArtistsProperty: env("CATALOG_PRIMARY_ARTISTS_PROPERTY", "Primary Artist(s)"),
    },
    calendar: {
      dataSourceId: env("RELEASE_CALENDAR_DATA_SOURCE_ID"),
      titleProperty: env("RELEASE_CALENDAR_TITLE_PROPERTY", "Name"),
      releaseDateProperty: env("RELEASE_CALENDAR_DATE_PROPERTY", "Release Date"),
      sourcePageIdProperty: env("RELEASE_CALENDAR_SOURCE_PAGE_ID_PROPERTY", "Catalog Page ID"),
      catalogNumberProperty: env("RELEASE_CALENDAR_CATALOG_NUMBER_PROPERTY", "Catalog Number"),
      primaryArtistsProperty: env("RELEASE_CALENDAR_PRIMARY_ARTISTS_PROPERTY", "Primary Artist(s)"),
      sourceUrlProperty: env("RELEASE_CALENDAR_SOURCE_URL_PROPERTY", "Catalog URL"),
      autoProvisionSchema: booleanEnv("AUTO_PROVISION_RELEASE_CALENDAR_SCHEMA", true),
      archiveIfReleaseDateRemoved: booleanEnv("ARCHIVE_CALENDAR_ITEM_IF_RELEASE_DATE_REMOVED", false),
    },
    webhook: {
      port: Number(env("PORT", "3000")),
      path: env("WEBHOOK_PATH", "/webhooks/notion"),
      verificationToken: env("NOTION_WEBHOOK_VERIFICATION_TOKEN", ""),
    },
  };
}
