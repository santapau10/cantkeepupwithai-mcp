const BASE_URL = process.env.CKUWAI_API_BASE_URL ?? "http://localhost:4000";

export class BackendError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = "BackendError";
  }
}

async function get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T> {
  const url = new URL(path, BASE_URL);
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }

  let res: Response;
  try {
    res = await fetch(url);
  } catch (err) {
    throw new BackendError(0, `Could not reach backend at ${BASE_URL} (is it running? ${err instanceof Error ? err.message : String(err)})`);
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new BackendError(res.status, body?.error ?? `Backend request failed with status ${res.status}`);
  }

  return res.json() as Promise<T>;
}

export interface TrendListItem {
  id: string;
  name: string;
  tag: string;
  mentions: number;
  pctChangeWeek: number;
  direction: "up" | "down";
  sparkline: number[];
}

export interface TrendReference {
  id: string;
  sourceName: string;
  title: string;
  url: string;
  postedAt: string;
  snippet: string | null;
  upvotes: number | null;
}

export interface TrendDetail {
  id: string;
  name: string;
  tag: string;
  summary: string;
  whyItMatters: string;
  mentions: number;
  pctChangeWeek: number;
  direction: "up" | "down";
  history: { day: string; mentions: number }[];
  references: TrendReference[];
}

export interface StorySource {
  id: string;
  sourceName: string;
  threadCount: number;
  url: string;
}

export interface Story {
  id: string;
  headline: string;
  summary: string;
  whyItMatters: string;
  storyTag: string;
  sortOrder: number;
  sources: StorySource[];
}

export interface Digest {
  id: string;
  issueDate: string;
  issueNumber: number;
  stories: Story[];
}

export interface DigestArchiveItem {
  id: string;
  issueDate: string;
  issueNumber: number;
  storyCount: number;
}

export interface SearchResults {
  trends: { id: string; name: string; tag: string }[];
  stories: { id: string; headline: string; storyTag: string; issueDate: string }[];
  tools: { id: string; name: string; field: string; sourceType: string }[];
}

export interface PipelineRun {
  id: string;
  ranAt: string;
  sourcesChecked: number;
  postsRead: number;
  storiesProduced: number;
  readingMinutesSaved: number;
}

export function getTrendingTopics(tag?: string) {
  return get<{ trends: TrendListItem[]; total: number; page: number; pageSize: number }>("/api/trends", { tag });
}

export function getTrendDetail(id: string) {
  return get<{ trend: TrendDetail }>(`/api/trends/${encodeURIComponent(id)}`);
}

export function getLatestDigest() {
  return get<{ digest: Digest }>("/api/digests/latest");
}

export function getDigestByDate(date: string) {
  return get<{ digest: Digest }>(`/api/digests/${encodeURIComponent(date)}`);
}

export function listDigestArchive(page?: number, pageSize?: number) {
  return get<{ digests: DigestArchiveItem[]; page: number; pageSize: number; total: number }>("/api/digests", {
    page,
    pageSize,
  });
}

export function searchToolbox(query: string) {
  return get<{ results: SearchResults }>("/api/search", { q: query });
}

export function getPipelineStats() {
  return get<{ pipelineRun: PipelineRun }>("/api/pipeline/stats");
}
