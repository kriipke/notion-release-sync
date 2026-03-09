import { safeRetrieveDataSource } from "./notion-client.js";

function hasProperty(schema, propertyName) {
  return Boolean(schema.properties?.[propertyName]);
}

export async function ensureCalendarSchema(notion, config, logger) {
  const calendarSchema = await safeRetrieveDataSource(notion, config.calendar.dataSourceId);

  const missing = [];
  if (!hasProperty(calendarSchema, config.calendar.titleProperty)) {
    throw new Error(
      `Release Calendar is missing its title property '${config.calendar.titleProperty}'. Rename the env var or fix the data source.`
    );
  }

  if (!hasProperty(calendarSchema, config.calendar.releaseDateProperty)) {
    missing.push([config.calendar.releaseDateProperty, { type: "date", date: {} }]);
  }
  if (!hasProperty(calendarSchema, config.calendar.sourcePageIdProperty)) {
    missing.push([config.calendar.sourcePageIdProperty, { type: "rich_text", rich_text: {} }]);
  }
  if (!hasProperty(calendarSchema, config.calendar.catalogNumberProperty)) {
    missing.push([config.calendar.catalogNumberProperty, { type: "rich_text", rich_text: {} }]);
  }
  if (!hasProperty(calendarSchema, config.calendar.primaryArtistsProperty)) {
    missing.push([config.calendar.primaryArtistsProperty, { type: "rich_text", rich_text: {} }]);
  }
  if (!hasProperty(calendarSchema, config.calendar.sourceUrlProperty)) {
    missing.push([config.calendar.sourceUrlProperty, { type: "url", url: {} }]);
  }

  if (missing.length === 0) {
    return calendarSchema;
  }

  if (!config.calendar.autoProvisionSchema) {
    throw new Error(
      `Release Calendar is missing required properties: ${missing.map(([name]) => name).join(", ")}. ` +
        `Either add them manually or set AUTO_PROVISION_RELEASE_CALENDAR_SCHEMA=true.`
    );
  }

  logger.info(`Provisioning missing Release Calendar properties: ${missing.map(([name]) => name).join(", ")}`);

  const properties = Object.fromEntries(missing);

  await notion.dataSources.update({
    data_source_id: config.calendar.dataSourceId,
    properties,
  });

  return safeRetrieveDataSource(notion, config.calendar.dataSourceId);
}
