import loungesData from "../../public/lounges.json";
import { afterEach, describe, expect, it, vi } from "vitest";
import { pinyin } from "pinyin-pro";
import { buildPinyinIndex } from "../../scripts/pinyin-builder.mjs";
import type { Lounge } from "../types";
import { loadPinyinIndex, matchPinyin } from "./pinyin-index";

afterEach(() => vi.unstubAllGlobals());

function indexFor(lounges: Lounge[]) {
  return new Map(Object.entries(buildPinyinIndex(lounges)));
}

const tokyo: Lounge = {
  id: "t1",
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
  departureType: "国际出发",
  securityType: "安检后",
  directions: "安检后左转",
  searchText: "亚洲 日本 东京 hnd sky lounge",
};

describe("pinyin index", () => {
  it("支持拼音查询中文地名（含空格分词）", async () => {
    const index = indexFor([tokyo]);
    expect(matchPinyin(index, "t1", "dongjing")).toBe(true);
    expect(matchPinyin(index, "t1", "dong jing")).toBe(true);
    expect(matchPinyin(index, "t1", "riben")).toBe(true);
  });

  it("不匹配的拼音返回 false", async () => {
    const index = indexFor([tokyo]);
    expect(matchPinyin(index, "t1", "daban")).toBe(false);
    expect(matchPinyin(index, "missing", "dongjing")).toBe(false);
  });

  it("英文名称仍可通过拼音索引命中", async () => {
    const index = indexFor([tokyo]);
    expect(matchPinyin(index, "t1", "sky lounge")).toBe(true);
  });

  it("支持撇号和空白归一化，拒绝空查询", () => {
    const index = indexFor([tokyo]);
    expect(matchPinyin(index, "t1", "dong'jing")).toBe(true);
    expect(matchPinyin(index, "t1", " \t' ")).toBe(false);
    expect(matchPinyin(index, "t1", "")).toBe(false);
  });

  it("全部真实数据与原客户端算法逐条一致", () => {
    const lounges = loungesData as Lounge[];
    const generated = buildPinyinIndex(lounges);
    expect(Object.keys(generated)).toHaveLength(lounges.length);
    for (const lounge of lounges) {
      const text = [
        lounge.country,
        lounge.city,
        lounge.airport,
        lounge.terminal,
        lounge.name,
        lounge.directions,
      ].join(" ");
      const expected = pinyin(text, {
        toneType: "none",
        type: "array",
        nonZh: "consecutive",
      })
        .join("")
        .replace(/\s+/g, "")
        .toLowerCase();
      expect(generated[lounge.id], lounge.id).toBe(expected);
    }
  });
});

describe("loadPinyinIndex", () => {
  it.each(["/", "/preview/"])("从 %s 基路径加载 JSON 并转为 Map", async (base) => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify(buildPinyinIndex([tokyo]))));
    vi.stubGlobal("fetch", fetchMock);
    const index = await loadPinyinIndex(base);
    expect(fetchMock).toHaveBeenCalledWith(`${base}pinyin-index.json`);
    expect(index).toBeInstanceOf(Map);
    expect(matchPinyin(index, "t1", "dongjing")).toBe(true);
  });

  it("HTTP 错误和网络错误向调用方抛出以便静默降级", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(loadPinyinIndex("/")).rejects.toThrow("HTTP 503");
    fetchMock.mockRejectedValue(new Error("offline"));
    await expect(loadPinyinIndex("/")).rejects.toThrow("offline");
  });

  it.each(["not json", "null", "[]", '{"t1":42}'])("无效响应 %s 不成为索引", async (body) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(body)));
    await expect(loadPinyinIndex("/")).rejects.toThrow();
  });
});
