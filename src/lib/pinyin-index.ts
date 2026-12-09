/** 拼音索引：贵宾厅 id -> 全字段无声调拼音串（非中文字符原样保留） */
export type PinyinIndex = Map<string, string>;

/** 异步读取构建期索引；调用方可在失败时静默降级为原有中英文搜索。 */
export async function loadPinyinIndex(baseUrl: string): Promise<PinyinIndex> {
  const response = await fetch(`${baseUrl}pinyin-index.json`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data: unknown = await response.json();
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("Invalid pinyin index");
  }
  const entries = Object.entries(data);
  if (entries.some(([, value]) => typeof value !== "string")) {
    throw new Error("Invalid pinyin index entry");
  }
  return new Map(entries as [string, string][]);
}

/** 用归一化后的查询词（去掉空格/撇号）匹配拼音串，如 "dongjing" 命中「东京」 */
export function matchPinyin(index: PinyinIndex, id: string, normalizedQuery: string): boolean {
  const haystack = index.get(id);
  if (!haystack) return false;
  const needle = normalizedQuery.replace(/[\s']/g, "");
  return needle.length > 0 && haystack.includes(needle);
}
