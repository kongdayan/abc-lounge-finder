import type { FilterKey, Lounge, ProgramFilters } from "../types";

const zhCollator = new Intl.Collator("zh-Hans-CN");

/** public 源数据保留 searchText；构建产物可省略，加载时仅补全一次。 */
export type LoungeData = Omit<Lounge, "searchText" | "scope" | "channels" | "cards"> &
  Partial<Pick<Lounge, "searchText" | "scope" | "channels" | "cards">>;

export const emptyPrograms: ProgramFilters = { scope: "", card: "" };

export function matchesProgram(item: Lounge, { scope, card }: ProgramFilters) {
  return (!scope || item.scope === scope) && (!card || item.cards.includes(card));
}

export function withSearchText(lounge: LoungeData): Lounge {
  // 新 SW 接管旧页面或离线升级时，缓存仍可能是原版境外快照。
  if (!lounge.scope || !lounge.channels || !lounge.cards) {
    lounge = { scope: "overseas", channels: ["dragonpass"], cards: ["abc-visa"], ...lounge };
  }
  if (typeof lounge.searchText === "string") return lounge as Lounge;
  // 严格对应 scripts/update-lounges.py 的 values + extra_search，包括空字段的空格。
  // childrenPolicy / serviceNote 不在原搜索范围内。
  const values = [
    lounge.continent,
    lounge.country,
    lounge.city,
    lounge.airport,
    lounge.code,
    lounge.name,
    lounge.terminal,
    lounge.departureType,
    lounge.securityType,
    lounge.directions,
  ];
  const extraSearch = [lounge.businessHours, lounge.boardingGate, lounge.facilities?.join(" ")]
    .filter(Boolean)
    .join(" ");
  if (extraSearch) values.push(extraSearch);
  return { ...lounge, searchText: values.join(" ").toLowerCase() } as Lounge;
}

export const filterLabels: Record<FilterKey, string> = {
  continent: "区域",
  country: "国家/地区",
  city: "城市",
  code: "机场代码",
  departureType: "出发类型",
  securityType: "安检",
};

export const filterKeys = Object.keys(filterLabels) as FilterKey[];
export const selectKeys = filterKeys.filter((key) => key !== "code");

export const emptyFilters: Record<FilterKey, string> = {
  continent: "",
  country: "",
  city: "",
  code: "",
  departureType: "",
  securityType: "",
};

/** 拆分「国际,国内」这类多选值 */
export function splitValues(value: string) {
  return value
    .split(/[，,、/]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

/** 从当前数据集中提取某个筛选维度的可选项（按中文排序） */
export function getOptions(key: FilterKey, source: Lounge[]) {
  const values = new Set<string>();
  source.forEach((item) => {
    if (key === "departureType") {
      splitValues(item.departureType).forEach((value) => values.add(value));
      return;
    }
    const value = item[key];
    if (value) values.add(value);
  });
  return Array.from(values).sort(zhCollator.compare);
}

export function matchesFilter(item: Lounge, key: FilterKey, value: string) {
  if (!value) return true;
  if (key === "departureType") return splitValues(item.departureType).includes(value);
  if (key === "code") {
    const needle = value.trim().toLowerCase();
    return needle ? item.code.toLowerCase().includes(needle) : true;
  }
  return item[key] === value;
}

/** 清除数据中已不存在的筛选值（数据更新后，旧分享链接可能残留失效值），并级联清除依赖项。
 *  code 为自由输入，不做校验。 */
export function validateFilters(
  current: Record<FilterKey, string>,
  lounges: Lounge[],
): Record<FilterKey, string> {
  const next = { ...current };
  const valid = (key: FilterKey) =>
    new Set(
      getOptions(
        key,
        lounges.filter(
          (item) =>
            (key === "continent" || matchesFilter(item, "continent", next.continent)) &&
            (key !== "city" || matchesFilter(item, "country", next.country)),
        ),
      ),
    );
  let changed = false;
  const clear = (key: FilterKey) => {
    if (next[key]) {
      next[key] = "";
      changed = true;
    }
  };
  if (next.continent && !valid("continent").has(next.continent)) {
    clear("continent");
    clear("country");
    clear("city");
  } else if (next.country && !valid("country").has(next.country)) {
    clear("country");
    clear("city");
  }
  if (next.city && !valid("city").has(next.city)) clear("city");
  if (next.departureType && !valid("departureType").has(next.departureType)) {
    clear("departureType");
  }
  if (next.securityType && !valid("securityType").has(next.securityType)) {
    clear("securityType");
  }
  return changed ? next : current;
}
