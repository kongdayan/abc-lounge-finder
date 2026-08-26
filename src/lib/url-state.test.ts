import { beforeEach, describe, expect, it } from "vitest";
import { readInitialState, writeStateToUrl } from "./url-state";
import { emptyFilters } from "./filters";

let search = "";
let lastUrl = "";

beforeEach(() => {
  search = "";
  lastUrl = "__unset__";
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
