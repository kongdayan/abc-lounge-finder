import { describe, expect, it } from "vitest";
import type { Lounge } from "../types";
import { buildPinyinIndex, matchPinyin } from "./pinyin-index";

const tokyo: Lounge = {
  id: "t1",
  continent: "亚洲",
  country: "日本",
  city: "东京",
  airport: "东京国际机场",
  code: "HND",
  terminal: "T3",
  name: "Sky Lounge",
  departureType: "国际出发",
  securityType: "安检后",
  directions: "安检后左转",
  searchText: "亚洲 日本 东京 hnd sky lounge",
};

describe("pinyin index", () => {
  it("支持拼音查询中文地名（含空格分词）", async () => {
    const index = await buildPinyinIndex([tokyo]);
    expect(matchPinyin(index, "t1", "dongjing")).toBe(true);
    expect(matchPinyin(index, "t1", "dong jing")).toBe(true);
    expect(matchPinyin(index, "t1", "riben")).toBe(true);
  });

  it("不匹配的拼音返回 false", async () => {
    const index = await buildPinyinIndex([tokyo]);
    expect(matchPinyin(index, "t1", "daban")).toBe(false);
    expect(matchPinyin(index, "missing", "dongjing")).toBe(false);
  });

  it("英文名称仍可通过拼音索引命中", async () => {
    const index = await buildPinyinIndex([tokyo]);
    expect(matchPinyin(index, "t1", "sky lounge")).toBe(true);
  });
});
