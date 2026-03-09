import {
  queryAllDataSourcePages,
  safeRetrieveDataSource,
} from "./notion-client.js";
import {
  buildDateProperty,
  buildRichTextProperty,
  buildTitleProperty,
  buildUrlProperty,
  getDateStart,
  getRichTextText,
  getTitleText,
} from "./notion-properties.js";
import { ensureCalendarSchema } from "./schema.js";

function normalizeDateString(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toISOString().slice(0, 10);
}

function buildCatalogUrl(pageId) {
  const compact = pageId.replace(/-/g, "");
  return `https://www.notion.so/${compact}`;
}

function buildDesiredCalendarProperties(catalogPage, config) {
  const title = getTitleText(catalogPage, config.catalog.titleProperty) || "Untitled";
  const releaseDate = normalizeDateString(getDateStart(catalogPage, config.catalog.releaseDateProperty));
  const catalogNumber = getRichTextText(catalogPage, config.catalog.catalogNumberProperty);
  const primaryArtists = getRichTextText(catalogPage, config.catalog.primaryArtistsProperty);

  return {
    [config.calendar.titleProperty]: buildTitleProperty(title),
    [config.calendar.releaseDateProperty]: buildDateProperty(releaseDate),
    [config.calendar.sourcePageIdProperty]: buildRichTextProperty(catalogPage.id),
    [config.calendar.catalogNumberProperty]: buildRichTextProperty(catalogNumber),
    [config.calendar.primaryArtistsProperty]: buildRichTextProperty(primaryArtists),
    [config.calendar.sourceUrlProperty]: buildUrlProperty(buildCatalogUrl(catalogPage.id)),
  };
}

function calendarNeedsUpdate(calendarPage, desired, config) {
  const currentTitle = getTitleText(calendarPage, config.calendar.titleProperty);
  const currentDate = normalizeDateString(getDateStart(calendarPage, config.calendar.releaseDateProperty));
  const currentSourcePageId = getRichTextText(calendarPage, config.calendar.sourcePageIdProperty);
  const currentCatalogNumber = getRichTextText(calendarPage, config.calendar.catalogNumberProperty);
  const currentPrimaryArtists = getRichTextText(calendarPage, config.calendar.primaryArtistsProperty);
  const currentSourceUrl = getRichTextText(calendarPage, config.calendar.sourceUrlProperty);

  const desiredTitle = desired[config.calendar.titleProperty].title[0]?.text?.content ?? "";
  const desiredDate = desired[config.calendar.releaseDateProperty].date?.start ?? null;
  const desiredSourcePageId = desired[config.calendar.sourcePageIdProperty].rich_text[0]?.text?.content ?? "";
  const desiredCatalogNumber = desired[config.calendar.catalogNumberProperty].rich_text[0]?.text?.content ?? "";
  const desiredPrimaryArtists = desired[config.calendar.primaryArtistsProperty].rich_text[0]?.text?.content ?? "";
  const desiredSourceUrl = desired[config.calendar.sourceUrlProperty].url ?? "";

  return (
    currentTitle !== desiredTitle ||
    currentDate !== desiredDate ||
    currentSourcePageId !== desiredSourcePageId ||
    currentCatalogNumber !== desiredCatalogNumber ||
    currentPrimaryArtists !== desiredPrimaryArtists ||
    currentSourceUrl !== desiredSourceUrl
  );
}

export async function runSync(notion, config, logger) {
  const catalogSchema = await safeRetrieveDataSource(notion, config.catalog.dataSourceId);
  const calendarSchema = await ensureCalendarSchema(notion, config, logger);

  for (const propertyName of [config.catalog.titleProperty, config.catalog.releaseDateProperty]) {
    if (!catalogSchema.properties?.[propertyName]) {
      throw new Error(`Catalog is missing required property '${propertyName}'.`);
    }
  }

  logger.debug("Catalog schema", Object.keys(catalogSchema.properties ?? {}));
  logger.debug("Release Calendar schema", Object.keys(calendarSchema.properties ?? {}));

  const catalogPages = await queryAllDataSourcePages(notion, config.catalog.dataSourceId);
  const calendarPages = await queryAllDataSourcePages(notion, config.calendar.dataSourceId);

  logger.info(`Loaded ${catalogPages.length} Catalog rows and ${calendarPages.length} Release Calendar rows.`);

  const calendarBySourcePageId = new Map();
  for (const page of calendarPages) {
    const sourcePageId = getRichTextText(page, config.calendar.sourcePageIdProperty);
    if (!sourcePageId) continue;
    calendarBySourcePageId.set(sourcePageId, page);
  }

  let created = 0;
  let updated = 0;
  let archived = 0;
  let skipped = 0;

  for (const catalogPage of catalogPages) {
    const sourcePageId = catalogPage.id;
    const releaseDate = normalizeDateString(getDateStart(catalogPage, config.catalog.releaseDateProperty));
    const existingCalendarPage = calendarBySourcePageId.get(sourcePageId);

    if (!releaseDate) {
      if (existingCalendarPage && config.calendar.archiveIfReleaseDateRemoved && !existingCalendarPage.in_trash) {
        await notion.pages.update({
          page_id: existingCalendarPage.id,
          archived: true,
        });
        archived += 1;
        logger.info(`Archived calendar item because source no longer has a release date: ${sourcePageId}`);
      } else {
        skipped += 1;
      }
      continue;
    }

    const desiredProperties = buildDesiredCalendarProperties(catalogPage, config);

    if (!existingCalendarPage) {
      await notion.pages.create({
        parent: {
          type: "data_source_id",
          data_source_id: config.calendar.dataSourceId,
        },
        properties: desiredProperties,
      });
      created += 1;
      logger.info(`Created Release Calendar item for Catalog page ${sourcePageId}`);
      continue;
    }

    if (calendarNeedsUpdate(existingCalendarPage, desiredProperties, config)) {
      await notion.pages.update({
        page_id: existingCalendarPage.id,
        properties: desiredProperties,
        archived: false,
      });
      updated += 1;
      logger.info(`Updated Release Calendar item for Catalog page ${sourcePageId}`);
    } else {
      skipped += 1;
    }
  }

  const summary = { created, updated, archived, skipped };
  logger.info("Sync complete.", summary);
  return summary;
}
