import { FAVORITES_KEY } from "./constants";

type RawFavorites = unknown[];

function readRaw(): RawFavorites {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** 读取当前格式（内容指纹字符串）的收藏 */
export function loadFavorites(): Set<string> {
  return new Set(readRaw().filter((value): value is string => typeof value === "string"));
}

/** 读取旧版格式的数字收藏（早期版本用自增行号做 id）。
 *  数据未发生行序变化时，数字 n 对应数据中第 n 条记录，可在加载数据后迁移。 */
export function loadLegacyNumericIds(): number[] {
  return readRaw().filter(
    (value): value is number => typeof value === "number" && Number.isInteger(value) && value > 0,
  );
}

export function saveFavorites(ids: Set<string>) {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // 写入失败（如隐私模式）时静默忽略，收藏仍在本会话内有效
  }
}

export function toggleInSet(set: Set<string>, id: string): Set<string> {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}
