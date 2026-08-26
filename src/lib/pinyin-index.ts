import type { Lounge } from "../types";

/** 拼音索引：贵宾厅 id -> 全字段无声调拼音串（非中文字符原样保留） */
export type PinyinIndex = Map<string, string>;

const PINYIN_FIELDS = ["country", "city", "airport", "terminal", "name", "directions"] as const;

/** 动态加载 pinyin-pro 并建立索引（拼音库单独分包，不增加首屏体积；失败时可静默降级） */
export async function buildPinyinIndex(lounges: Lounge[]): Promise<PinyinIndex> {
  const { pinyin } = await import("pinyin-pro");
  const index: PinyinIndex = new Map();
  for (const lounge of lounges) {
    const text = PINYIN_FIELDS.map((field) => lounge[field]).join(" ");
    const chars = pinyin(text, { toneType: "none", type: "array", nonZh: "consecutive" });
    index.set(lounge.id, chars.join("").replace(/\s+/g, "").toLowerCase());
  }
  return index;
}

/** 用归一化后的查询词（去掉空格/撇号）匹配拼音串，如 "dongjing" 命中「东京」 */
export function matchPinyin(index: PinyinIndex, id: string, normalizedQuery: string): boolean {
  const haystack = index.get(id);
  if (!haystack) return false;
  const needle = normalizedQuery.replace(/[\s']/g, "");
  return needle.length > 0 && haystack.includes(needle);
}
