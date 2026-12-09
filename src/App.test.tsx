// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import type { Lounge } from "./types";
import { CARD_PREFERENCE_KEY } from "./lib/card-preference";
import { FAVORITES_KEY } from "./lib/constants";

const overseas: Lounge = {
  id: "old-visa",
  legacyId: 1,
  scope: "overseas",
  channels: ["dragonpass"],
  cards: ["abc-visa"],
  continent: "亚洲",
  country: "中国-香港",
  city: "香港",
  airport: "香港国际机场",
  code: "HKG",
  name: "香港测试厅",
  terminal: "T1",
  departureType: "国际出发",
  securityType: "安检后",
  directions: "向左",
  searchText: "香港 hkg 测试厅",
};
const domestic: Lounge = {
  ...overseas,
  id: "domestic",
  legacyId: undefined,
  scope: "domestic",
  cards: [],
  country: "中国",
  city: "北京",
  airport: "北京首都机场",
  code: "PEK",
  name: "北京测试厅",
  searchText: "北京 pek 测试厅",
};

function choose(label: string, option: string) {
  fireEvent.click(screen.getByRole("button", { name: label }));
  fireEvent.click(screen.getByRole("option", { name: option }));
}

beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.stubGlobal(
    "fetch",
    vi.fn(
      async (url: string) =>
        new Response(JSON.stringify(url.endsWith("lounges.json") ? [domestic, overseas] : {})),
    ),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("global lounge filters", () => {
  it("默认全部、卡片筛选级联、徽章，以及刷新后恢复和切回全部", async () => {
    let view = render(<App />);
    await screen.findByRole("article", { name: "北京测试厅" });
    expect(screen.getAllByRole("article")).toHaveLength(2);
    choose("我的卡片", "农行 Visa（境外）");
    expect(screen.getAllByRole("article")).toHaveLength(1);
    const card = screen.getByRole("article", { name: "香港测试厅" });
    expect(within(card).getByText("龙腾")).toBeDefined();
    expect(within(card).getByText("农行 Visa")).toBeDefined();
    expect(localStorage.getItem(CARD_PREFERENCE_KEY)).toBe("abc-visa");
    fireEvent.click(screen.getByRole("button", { name: "按国家/地区筛选" }));
    expect(screen.getAllByRole("option").map((el) => el.textContent)).toEqual(["中国-香港"]);
    view.unmount();
    window.history.replaceState(null, "", "/");
    view = render(<App />);
    await screen.findByRole("article", { name: "香港测试厅" });
    expect(screen.getAllByRole("article")).toHaveLength(1);
    choose("我的卡片", "全部卡种");
    expect(screen.getAllByRole("article")).toHaveLength(2);
    expect(localStorage.getItem(CARD_PREFERENCE_KEY)).toBe("");
    view.unmount();
    window.history.replaceState(null, "", "/");
    render(<App />);
    await screen.findByRole("article", { name: "北京测试厅" });
    expect(screen.getAllByRole("article")).toHaveLength(2);
  });

  it("URL 范围优先，分享链接不覆盖偏好；主动选择全部会保存", async () => {
    localStorage.setItem(CARD_PREFERENCE_KEY, "abc-visa");
    window.history.replaceState(null, "", "/?scope=domestic");
    render(<App />);
    await screen.findByRole("article", { name: "北京测试厅" });
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(localStorage.getItem(CARD_PREFERENCE_KEY)).toBe("abc-visa");
    choose("我的卡片", "全部卡种");
    expect(localStorage.getItem(CARD_PREFERENCE_KEY)).toBe("");
  });

  it("旧 q 分享链接可用，数字收藏在国内数据插入后仍正确迁移", async () => {
    localStorage.setItem(FAVORITES_KEY, "[1]");
    window.history.replaceState(null, "", "/?q=HKG");
    render(<App />);
    await screen.findByRole("article", { name: "香港测试厅" });
    await waitFor(() =>
      expect(JSON.parse(localStorage.getItem(FAVORITES_KEY)!)).toEqual(["old-visa"]),
    );
    expect(screen.getByRole("button", { name: "取消收藏 香港测试厅" })).toBeDefined();
  });

  it("初始卡种与范围会清除冲突的级联地理项", async () => {
    window.history.replaceState(null, "", "/?scope=overseas&country=中国&city=北京");
    render(<App />);
    await screen.findByRole("article", { name: "香港测试厅" });
    expect(screen.getAllByRole("article")).toHaveLength(1);
  });

  it("旧版 SW 数据未升级时仍正确迁移数字收藏", async () => {
    const {
      scope: _scope,
      channels: _channels,
      cards: _cards,
      legacyId: _legacyId,
      ...old
    } = overseas;
    localStorage.setItem(FAVORITES_KEY, "[1]");
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async (url: string) =>
          new Response(JSON.stringify(url.endsWith("lounges.json") ? [old] : {})),
      ),
    );
    render(<App />);
    await screen.findByRole("article", { name: "香港测试厅" });
    await waitFor(() =>
      expect(JSON.parse(localStorage.getItem(FAVORITES_KEY)!)).toEqual(["old-visa"]),
    );
  });

  it("数据加载失败时保留尚未迁移的数字收藏", async () => {
    localStorage.setItem(FAVORITES_KEY, "[1]");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline without cache")));
    render(<App />);
    await screen.findByText("数据加载失败，请稍后重试。");
    expect(localStorage.getItem(FAVORITES_KEY)).toBe("[1]");
  });
});
