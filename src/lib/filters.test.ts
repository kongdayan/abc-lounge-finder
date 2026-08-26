import { describe, expect, it } from "vitest";
import type { Lounge } from "../types";
import { getOptions, matchesFilter, splitValues } from "./filters";

function make(overrides: Partial<Lounge>): Lounge {
  return {
    id: "id-1",
    continent: "亚洲",
    country: "日本",
    city: "东京",
    airport: "东京国际机场",
    code: "HND",
    terminal: "T3",
    name: "Sky Lounge",
    departureType: "国际出发,国内出发",
    securityType: "安检后",
    directions: "安检后左转",
    searchText: "亚洲 日本 东京 hnd sky lounge",
    ...overrides,
  };
}

describe("splitValues", () => {
  it("拆分逗号/顿号/斜杠分隔的多选值", () => {
    expect(splitValues("国际出发,国内出发")).toEqual(["国际出发", "国内出发"]);
    expect(splitValues("国际，国内、安检前/安检后")).toEqual(["国际", "国内", "安检前", "安检后"]);
    expect(splitValues("")).toEqual([]);
  });
});

describe("matchesFilter", () => {
  const lounge = make({});

  it("空筛选值总是匹配", () => {
    expect(matchesFilter(lounge, "city", "")).toBe(true);
  });

  it("区域/国家/城市精确匹配", () => {
    expect(matchesFilter(lounge, "continent", "亚洲")).toBe(true);
    expect(matchesFilter(lounge, "country", "韩国")).toBe(false);
  });

  it("机场代码大小写不敏感且支持片段匹配", () => {
    expect(matchesFilter(lounge, "code", "hnd")).toBe(true);
    expect(matchesFilter(lounge, "code", "HN")).toBe(true);
    expect(matchesFilter(lounge, "code", "pek")).toBe(false);
  });

  it("出发类型按拆分后的值匹配", () => {
    expect(matchesFilter(lounge, "departureType", "国内出发")).toBe(true);
    expect(matchesFilter(lounge, "departureType", "国际出发,国内出发")).toBe(false);
  });
});

describe("getOptions", () => {
  it("去重并按中文排序", () => {
    const lounges = [
      make({ id: "a", city: "大阪" }),
      make({ id: "b", city: "东京" }),
      make({ id: "c", city: "大阪" }),
    ];
    expect(getOptions("city", lounges)).toEqual(["大阪", "东京"]);
  });

  it("出发类型选项来自拆分后的值", () => {
    const lounges = [make({}), make({ id: "b", departureType: "国际出发" })];
    expect(getOptions("departureType", lounges)).toEqual(["国际出发", "国内出发"]);
  });
});

import { validateFilters } from "./filters";
import { emptyFilters } from "./filters";

describe("validateFilters", () => {
  const lounges = [
    make({ id: "a", continent: "亚洲", country: "日本", city: "东京" }),
    make({ id: "b", continent: "欧洲", country: "法国", city: "巴黎" }),
  ];

  it("保留仍有效的筛选值", () => {
    const filters = { ...emptyFilters, continent: "亚洲", city: "东京" };
    expect(validateFilters(filters, lounges)).toEqual(filters);
  });

  it("清除失效值并级联清除依赖项", () => {
    const filters = { ...emptyFilters, continent: "南美洲", country: "日本", city: "东京" };
    const next = validateFilters(filters, lounges);
    expect(next.continent).toBe("");
    expect(next.country).toBe("");
    expect(next.city).toBe("");
  });

  it("code 为自由输入，不做校验", () => {
    const filters = { ...emptyFilters, code: "zzz" };
    expect(validateFilters(filters, lounges)).toEqual(filters);
  });
});
