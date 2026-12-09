import { beforeEach, describe, expect, it } from "vitest";
import { readInitialState, writeStateToUrl } from "./url-state";
import { emptyFilters } from "./filters";

let search = "";
let lastUrl = "";

beforeEach(() => {
  search = "";
  lastUrl = "__unset__";
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: () => null },
  });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      location: {
        get search() {
          return search;
        },
        pathname: "/",
      },
      history: {
        replaceState: (_state: unknown, _title: string, url?: string | URL | null) => {
          lastUrl = String(url ?? "");
        },
      },
    },
  });
});

describe("readInitialState", () => {
  it("从 URL 还原查询与筛选", () => {
    search = "?q=东京&city=东京&code=hnd";
    const state = readInitialState();
    expect(state.query).toBe("东京");
    expect(state.filters.city).toBe("东京");
    expect(state.filters.code).toBe("hnd");
  });

  it("无参数时返回空状态", () => {
    const state = readInitialState();
    expect(state.query).toBe("");
    expect(state.filters).toEqual(emptyFilters);
  });
});

describe("writeStateToUrl", () => {
  it("把非空状态写回 URL", () => {
    writeStateToUrl("北京", { ...emptyFilters, country: "中国" });
    expect(lastUrl).toContain("q=%E5%8C%97%E4%BA%AC");
    expect(lastUrl).toContain("country=%E4%B8%AD%E5%9B%BD");
  });

  it("空状态清空查询串", () => {
    writeStateToUrl("", emptyFilters);
    expect(lastUrl).toBe("/");
  });
});

import { CARD_PREFERENCE_KEY } from "./card-preference";
import { afterEach, vi } from "vitest";
afterEach(() => vi.unstubAllGlobals());

describe("URL priority over local card preference", () => {
  beforeEach(() => {
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => (key === CARD_PREFERENCE_KEY ? "abc-visa" : null),
    });
  });
  it("无查询条件时恢复卡片偏好", () => {
    expect(readInitialState().programs).toEqual({ scope: "", card: "abc-visa" });
  });
  it("显式范围不继承本地卡种，旧分享链接也不受本地偏好限制", () => {
    for (const url of ["?scope=domestic", "?scope=overseas", "?q=HKG", "?card="]) {
      search = url;
      expect(readInitialState().programs.card).toBe("");
    }
  });
  it("还原显式卡种与范围，并忽略非法值", () => {
    search = "?card=abc-visa&scope=overseas";
    expect(readInitialState().programs).toEqual({ scope: "overseas", card: "abc-visa" });
    search = "?card=invalid&scope=invalid";
    expect(readInitialState().programs).toEqual({ scope: "", card: "" });
  });
  it("新筛选分享链接往返一致", () => {
    const programs = { scope: "overseas", card: "abc-visa" } as const;
    writeStateToUrl("HKG", emptyFilters, programs);
    search = lastUrl;
    expect(readInitialState()).toEqual({ query: "HKG", filters: emptyFilters, programs });
  });
});
