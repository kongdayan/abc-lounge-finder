import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CARD_PREFERENCE_KEY, loadCardPreference, saveCardPreference } from "./card-preference";

let values: Map<string, string>;
beforeEach(() => {
  values = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("card preference", () => {
  it("首次访问展示全部，选择卡片及切回全部都可在下次恢复", () => {
    expect(loadCardPreference()).toBe("");
    saveCardPreference("abc-visa");
    expect(loadCardPreference()).toBe("abc-visa");
    saveCardPreference("");
    expect(values.get(CARD_PREFERENCE_KEY)).toBe("");
    expect(loadCardPreference()).toBe("");
  });

  it("忽略未知卡种与损坏值", () => {
    values.set(CARD_PREFERENCE_KEY, "obsolete-card");
    expect(loadCardPreference()).toBe("");
    saveCardPreference("obsolete-card");
    expect(loadCardPreference()).toBe("");
  });

  it("隐私模式存储不可用仍可安全启动", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("quota");
      },
    });
    expect(loadCardPreference()).toBe("");
    expect(() => saveCardPreference("abc-visa")).not.toThrow();
  });
});
