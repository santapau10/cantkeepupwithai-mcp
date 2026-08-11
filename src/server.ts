import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  BackendError,
  getDigestByDate,
  getLatestDigest,
  getPipelineStats,
  getTrendDetail,
  getTrendingTopics,
  listDigestArchive,
  searchToolbox,
} from "./client.js";

function jsonResult(data: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
}

function errorResult(err: unknown) {
  const message = err instanceof BackendError ? err.message : err instanceof Error ? err.message : String(err);
  return { content: [{ type: "text" as const, text: `Error: ${message}` }], isError: true };
}

export function createServer(): McpServer {
  const server = new McpServer({
    name: "cantkeepupwithai-mcp",
    version: "0.1.0",
  });

  server.registerTool(
    "get_trending_topics",
    {
      title: "Get trending AI topics",
      description:
        "Lists the AI trends currently tracked by cantkeepupwithai.com, ranked by mentions over the last 30 days. " +
        "Each trend includes its mention count, week-over-week percent change, direction (up/down), and a 7-day sparkline.",
      inputSchema: {
        tag: z.string().optional().describe("Optional tag to filter trends by (e.g. a topic category)."),
      },
    },
    async ({ tag }) => {
      try {
        const data = await getTrendingTopics(tag);
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.registerTool(
    "get_trend_detail",
    {
      title: "Get trend detail",
      description:
        "Fetches full detail for a single AI trend by its id: summary, why it matters, full mention history, and the source references (posts/articles) behind it.",
      inputSchema: {
        id: z.string().describe("The trend's id, as returned by get_trending_topics."),
      },
    },
    async ({ id }) => {
      try {
        const data = await getTrendDetail(id);
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.registerTool(
    "get_daily_digest",
    {
      title: "Get daily digest",
      description:
        "Fetches the daily AI news digest: a set of stories with headline, summary, why-it-matters, and sources. " +
        "Omit `date` to get the latest published digest, or pass a date (YYYY-MM-DD) to get that day's digest.",
      inputSchema: {
        date: z.string().optional().describe("Digest date in YYYY-MM-DD format. Omit for the latest digest."),
      },
    },
    async ({ date }) => {
      try {
        const data = date ? await getDigestByDate(date) : await getLatestDigest();
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.registerTool(
    "list_digest_archive",
    {
      title: "List digest archive",
      description: "Lists past daily digests (id, issue date, issue number, story count), paginated, newest first.",
      inputSchema: {
        page: z.number().int().min(1).optional().describe("Page number, 1-indexed. Defaults to 1."),
        pageSize: z.number().int().min(1).max(50).optional().describe("Results per page (max 50). Defaults to 20."),
      },
    },
    async ({ page, pageSize }) => {
      try {
        const data = await listDigestArchive(page, pageSize);
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.registerTool(
    "search_toolbox",
    {
      title: "Search cantkeepupwithai.com",
      description:
        "Full-site search across trends, digest stories, and the AI toolbox. Returns up to 5 matches per category. " +
        "Query must be at least 2 characters.",
      inputSchema: {
        query: z.string().min(2).describe("Search text (minimum 2 characters)."),
      },
    },
    async ({ query }) => {
      try {
        const data = await searchToolbox(query);
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  server.registerTool(
    "get_pipeline_stats",
    {
      title: "Get pipeline stats",
      description:
        "Fetches stats from the most recent ingestion pipeline run: sources checked, posts read, stories produced, and estimated reading minutes saved.",
      inputSchema: {},
    },
    async () => {
      try {
        const data = await getPipelineStats();
        return jsonResult(data);
      } catch (err) {
        return errorResult(err);
      }
    },
  );

  return server;
}
