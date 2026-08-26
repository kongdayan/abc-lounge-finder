import { emptyFilters, filterKeys } from "./filters";
import type { FilterKey } from "../types";

/** 从 URL 读取初始查询状态（支持分享链接还原筛选） */
export function readInitialState() {
  const params = new URLSearchParams(window.location.search);
  const filters = { ...emptyFilters };
  filterKeys.forEach((key) => {
    filters[key] = params.get(key) ?? "";
  });
  return {
    query: params.get("q") ?? "",
    filters,
  };
}

/** 把查询状态写回 URL（replaceState，不产生历史记录） */
export function writeStateToUrl(query: string, filters: Record<FilterKey, string>) {
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  filterKeys.forEach((key) => {
    if (filters[key].trim()) params.set(key, filters[key].trim());
  });
  const search = params.toString();
  window.history.replaceState(null, "", search ? `?${search}` : window.location.pathname);
}
