import type { FilterKey, Lounge } from "../types";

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
  return Array.from(values).sort((a, b) => a.localeCompare(b, "zh-Hans-CN"));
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
