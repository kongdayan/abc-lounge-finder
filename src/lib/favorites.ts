import type { Lounge } from "../types";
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

export function toggleInSet<T>(set: Set<T>, id: T): Set<T> {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

/** legacyId 独立于新数据行序；旧离线快照才使用原行号回退。 */
export function migrateLegacyFavorites(
  items: readonly (Pick<Lounge, "id" | "legacyId"> & Partial<Pick<Lounge, "scope">>)[],
  current: Set<string>,
  legacy: readonly number[],
): Set<string> {
  if (legacy.length === 0) return current;
  const next = new Set(current);
  const mapped = items.some((item) => item.legacyId !== undefined || item.scope !== undefined);
  const byNumber = new Map(
    items.map((item, index) => [mapped ? item.legacyId : index + 1, item.id]),
  );
  for (const row of legacy) {
    const id = byNumber.get(row);
    if (id) next.add(id);
  }
  return next;
}
