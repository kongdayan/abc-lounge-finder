import { beforeEach, describe, expect, it } from "vitest";
import { loadFavorites, loadLegacyNumericIds, saveFavorites, toggleInSet } from "./favorites";

function installLocalStorage() {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => store.clear(),
      key: (index: number) => Array.from(store.keys())[index] ?? null,
      get length() {
        return store.size;
      },
    },
  });
  return store;
}

describe("favorites", () => {
  let store: Map<string, string>;

  beforeEach(() => {
    store = installLocalStorage();
  });

  it("读写字符串收藏并过滤非法值", () => {
    store.set("abc-lounge-favorites-v1", JSON.stringify(["a1b2", 7, null, "c3d4"]));
    expect(loadFavorites()).toEqual(new Set(["a1b2", "c3d4"]));
    expect(loadLegacyNumericIds()).toEqual([7]);
  });

  it("save/load 往返一致", () => {
    saveFavorites(new Set(["x", "y"]));
    expect(loadFavorites()).toEqual(new Set(["x", "y"]));
  });

  it("toggleInSet 不修改原集合", () => {
    const original = new Set(["a"]);
    const next = toggleInSet(original, "b");
    expect(original).toEqual(new Set(["a"]));
    expect(next).toEqual(new Set(["a", "b"]));
    expect(toggleInSet(next, "a")).toEqual(new Set(["b"]));
  });

  it("存储损坏时返回空集合", () => {
    store.set("abc-lounge-favorites-v1", "{oops");
    expect(loadFavorites()).toEqual(new Set());
    expect(loadLegacyNumericIds()).toEqual([]);
  });
});

import { migrateLegacyFavorites } from "./favorites";

describe("global expansion favorite compatibility", () => {
  it("新增国内数据插入/重排后，数字收藏不会错误指向新贵宾厅", () => {
    const items = [
      { id: "domestic" },
      { id: "old-second", legacyId: 2 },
      { id: "old-first", legacyId: 1 },
    ];
    const saved = new Set(["existing-fingerprint"]);
    expect(migrateLegacyFavorites(items, saved, [1, 2, 999])).toEqual(
      new Set(["existing-fingerprint", "old-first", "old-second"]),
    );
    expect(saved).toEqual(new Set(["existing-fingerprint"]));
    expect(migrateLegacyFavorites(items, saved, [])).toBe(saved);
  });
  it("旧离线快照继续支持原行号迁移", () => {
    expect(migrateLegacyFavorites([{ id: "old-a" }, { id: "old-b" }], new Set(), [2])).toEqual(
      new Set(["old-b"]),
    );
  });
});
