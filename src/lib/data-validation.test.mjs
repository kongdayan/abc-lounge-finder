import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { validateData } from "../../scripts/validate-data.mjs";

const fields = [
  "continent",
  "country",
  "city",
  "airport",
  "code",
  "name",
  "terminal",
  "departureType",
  "securityType",
  "directions",
];
function fixture() {
  const domestic = {
    continent: "亚洲",
    country: "中国",
    city: "北京",
    airport: "首都机场",
    code: "PEK",
    name: "测试厅",
    terminal: "T1",
    departureType: "国内出发",
    securityType: "安检后",
    directions: "",
    scope: "domestic",
    channels: ["dragonpass"],
    cards: [],
    searchText: "pek",
  };
  const overseas = {
    ...domestic,
    scope: "overseas",
    country: "中国-香港",
    code: "HKG",
    cards: ["abc-visa"],
    searchText: "hkg",
    legacyId: 1,
  };
  const rows = [domestic, overseas].map((row) => ({
    ...row,
    id: createHash("sha256")
      .update(fields.map((key) => row[key]).join("\x1f"))
      .digest("hex")
      .slice(0, 12),
  }));
  const meta = {
    records: 2,
    sources: rows.map((row, index) => ({
      id: `source-${index}`,
      scope: row.scope,
      channel: "dragonpass",
      card: row.cards[0] ?? null,
      records: 1,
      airports: 1,
    })),
  };
  return { rows, meta };
}
function validate(rows, meta) {
  const raw = JSON.stringify(rows);
  return validateData(
    raw,
    { ...meta, sha256: createHash("sha256").update(raw).digest("hex") },
    { total: 2, domestic: 1, overseas: 1 },
  );
}

describe("multi-source data validation", () => {
  it("接受合法的多范围数据与未来渠道", () => {
    const { rows, meta } = fixture();
    rows[0].channels.push("yuetu");
    expect(validate(rows, meta).scopes).toEqual({ domestic: 1, overseas: 1 });
  });
  it.each([
    ["scope", "invalid"],
    ["channels", []],
    ["channels", ["unknown"]],
    ["channels", ["dragonpass", "dragonpass"]],
    ["cards", "abc-visa"],
    ["cards", [""]],
    ["cards", [12]],
    ["cards", ["abc-visa", "abc-visa"]],
    ["cards", ["abc-visa"]],
    ["legacyId", -1],
    ["id", "broken"],
    ["country", "日本"],
  ])("拒绝非法 %s = %j", (key, value) => {
    const { rows, meta } = fixture();
    rows[0][key] = value;
    expect(() => validate(rows, meta)).toThrow();
  });
  it("国内扩容不能掩盖境外源的计数错误", () => {
    const { rows, meta } = fixture();
    meta.sources[1].records = 0;
    expect(() => validate(rows, meta)).toThrow(/权益源/);
  });
  it("重复旧行号会被拒绝", () => {
    const { rows, meta } = fixture();
    rows[0].legacyId = 1;
    expect(() => validate(rows, meta)).toThrow(/legacyId/);
  });
});
