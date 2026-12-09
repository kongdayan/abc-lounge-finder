import { describe, expect, it } from "vitest";
import loungesData from "../../public/lounges.json";
import type { Lounge } from "../types";
import { getOptions, matchesFilter, splitValues, withSearchText } from "./filters";

function make(overrides: Partial<Lounge>): Lounge {
  return {
    id: "id-1",
    scope: "overseas",
    channels: ["dragonpass"],
    cards: ["abc-visa"],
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

describe("withSearchText", () => {
  it("所有真实数据去掉 searchText 后可精确还原原值，且不修改源对象", () => {
    const lounges = loungesData as Lounge[];
    for (const { searchText, ...data } of lounges) {
      const hydrated = withSearchText(data);
      expect(hydrated.searchText, data.id).toBe(searchText);
      expect(hydrated).toEqual({ ...data, searchText });
      expect(data).not.toHaveProperty("searchText");
      expect(withSearchText(hydrated)).toBe(hydrated);
    }
  });

  it("保留源数据已有的 searchText（包括空字符串）", () => {
    for (const searchText of ["custom index", ""]) {
      const lounge = make({ searchText });
      expect(withSearchText(lounge)).toBe(lounge);
    }
  });

  it("按 Python 同步脚本的顺序拼接扩展字段，不加入政策和须知", () => {
    const data = {
      ...make({}),
      searchText: undefined,
      businessHours: "24H",
      boardingGate: "F3",
      facilities: ["WiFi", "淋浴"],
      childrenPolicy: "政策",
      serviceNote: "须知",
    };
    expect(withSearchText(data).searchText).toBe(
      "亚洲 日本 东京 东京国际机场 hnd sky lounge t3 国际出发,国内出发 安检后 安检后左转 24h f3 wifi 淋浴",
    );
  });

  it("保留核心字段空位，只忽略空的扩展字段", () => {
    const data = { ...make({ directions: "" }), searchText: undefined };
    const core = "亚洲 日本 东京 东京国际机场 hnd sky lounge t3 国际出发,国内出发 安检后 ";
    expect(withSearchText(data).searchText).toBe(core);
    expect(withSearchText({ ...data, businessHours: "", facilities: [] }).searchText).toBe(core);
    expect(withSearchText({ ...data, boardingGate: "A1" }).searchText).toBe(`${core} a1`);
  });
});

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

import { matchesProgram } from "./filters";

describe("scope and card filtering", () => {
  const rows = [
    make({ id: "visa", country: "中国-香港", city: "香港", code: "HKG" }),
    make({
      id: "domestic",
      scope: "domestic",
      country: "中国",
      city: "北京",
      code: "PEK",
      cards: [],
    }),
    make({ id: "other", cards: [] }),
  ];
  it("全部卡种包含无卡种绑定的数据，农行 Visa 只匹配明确权益", () => {
    expect(rows.filter((row) => matchesProgram(row, { scope: "", card: "" }))).toHaveLength(3);
    const visa = rows.filter((row) => matchesProgram(row, { scope: "", card: "abc-visa" }));
    expect(visa.map((row) => row.id)).toEqual(["visa"]);
    expect(getOptions("country", visa)).toEqual(["中国-香港"]);
    expect(getOptions("city", visa)).toEqual(["香港"]);
  });
  it("范围与卡种取交集，国内不包含港澳台", () => {
    expect(
      rows
        .filter((row) => matchesProgram(row, { scope: "domestic", card: "" }))
        .map((row) => row.code),
    ).toEqual(["PEK"]);
    expect(
      rows.filter((row) => matchesProgram(row, { scope: "domestic", card: "abc-visa" })),
    ).toEqual([]);
  });
  it("卡种变化后清除无效地理项，级联保持一致", () => {
    const visa = rows.filter((row) => matchesProgram(row, { scope: "", card: "abc-visa" }));
    expect(validateFilters({ ...emptyFilters, country: "中国", city: "北京" }, visa)).toEqual(
      emptyFilters,
    );
    expect(
      validateFilters({ ...emptyFilters, country: "中国-香港", city: "东京" }, rows).city,
    ).toBe("");
  });
  it("加载旧 SW 缓存时补全原境外权益字段且保持指纹", () => {
    const { scope: _scope, channels: _channels, cards: _cards, ...legacy } = make({});
    expect(withSearchText(legacy)).toMatchObject({
      id: legacy.id,
      scope: "overseas",
      channels: ["dragonpass"],
      cards: ["abc-visa"],
    });
  });
});
