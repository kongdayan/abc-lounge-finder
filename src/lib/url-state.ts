import { emptyFilters, filterKeys } from "./filters";
import { isCardId } from "../data/programs";
import { loadCardPreference } from "./card-preference";
import type { FilterKey, ProgramFilters } from "../types";

/** 从 URL 读取初始查询状态（支持分享链接还原筛选） */
export function readInitialState() {
  const params = new URLSearchParams(window.location.search);
  const filters = { ...emptyFilters };
  filterKeys.forEach((key) => {
    filters[key] = params.get(key) ?? "";
  });
  // 旧分享链接（如 ?q=HKG）也应完整还原，不受接收者的本地卡片限制。
  const shared = ["q", "scope", "card", ...filterKeys].some((key) => params.has(key));
  const scope = params.get("scope");
  const card = shared ? (params.get("card") ?? "") : loadCardPreference();
  const programs: ProgramFilters = {
    scope: scope === "domestic" || scope === "overseas" ? scope : "",
    card: isCardId(card) ? card : "",
  };
  return {
    programs,
    query: params.get("q") ?? "",
    filters,
  };
}

/** 把查询状态写回 URL（replaceState，不产生历史记录） */
export function writeStateToUrl(
  query: string,
  filters: Record<FilterKey, string>,
  programs: ProgramFilters = { scope: "", card: "" },
) {
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  filterKeys.forEach((key) => {
    if (filters[key].trim()) params.set(key, filters[key].trim());
  });
  if (programs.scope) params.set("scope", programs.scope);
  if (programs.card) params.set("card", programs.card);
  const search = params.toString();
  window.history.replaceState(null, "", search ? `?${search}` : window.location.pathname);
}
