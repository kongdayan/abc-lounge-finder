import { GITHUB_REPO } from "./constants";

export type ReleaseInfo = {
  tag_name: string;
  name: string;
  body: string;
  published_at: string;
  html_url: string;
};

const CACHE_KEY = "abc-lounge-releases-cache-v1";
const CACHE_TTL_MS = 30 * 60 * 1000;

type ReleaseCache = { at: number; data: ReleaseInfo[] };

function readCache(): ReleaseInfo[] | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ReleaseCache;
    if (Date.now() - parsed.at < CACHE_TTL_MS && Array.isArray(parsed.data)) {
      return parsed.data;
    }
  } catch {
    // 缓存损坏时忽略，走网络请求
  }
  return null;
}

function writeCache(data: ReleaseInfo[]) {
  try {
    const payload: ReleaseCache = { at: Date.now(), data };
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // 忽略写入失败
  }
}

/** 拉取 GitHub Releases（带 30 分钟本地缓存，降低 API 限流风险） */
export async function fetchReleases(): Promise<ReleaseInfo[]> {
  const cached = readCache();
  if (cached) return cached;

  const response = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases?per_page=30`, {
    headers: { Accept: "application/vnd.github+json" },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = (await response.json()) as ReleaseInfo[];
  writeCache(data);
  return data;
}
