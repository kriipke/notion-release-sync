import { Client, APIErrorCode, isNotionClientError } from "@notionhq/client";

export function createNotionClient(config) {
  return new Client({
    auth: config.notionApiKey,
    notionVersion: config.notionVersion,
  });
}

export async function queryAllDataSourcePages(notion, dataSourceId, query = {}) {
  const results = [];
  let start_cursor = undefined;

  do {
    const response = await notion.dataSources.query({
      data_source_id: dataSourceId,
      start_cursor,
      ...query,
    });
    results.push(...response.results.filter((item) => item.object === "page"));
    start_cursor = response.has_more ? response.next_cursor : undefined;
  } while (start_cursor);

  return results;
}

export async function safeRetrieveDataSource(notion, dataSourceId) {
  try {
    return await notion.dataSources.retrieve({ data_source_id: dataSourceId });
  } catch (error) {
    if (isNotionClientError(error)) {
      if (error.code === APIErrorCode.ObjectNotFound) {
        throw new Error(`Data source not found or not shared with integration: ${dataSourceId}`);
      }
      if (error.code === APIErrorCode.Unauthorized) {
        throw new Error(`Notion API rejected the token while retrieving data source ${dataSourceId}`);
      }
    }
    throw error;
  }
}
