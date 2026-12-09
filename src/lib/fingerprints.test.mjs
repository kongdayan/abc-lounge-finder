import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
const rows = JSON.parse(
  readFileSync(new URL("../../public/lounges.json", import.meta.url), "utf8"),
);
const legacyIds = JSON.parse(
  readFileSync(new URL("./legacy-fingerprints.test.json", import.meta.url), "utf8"),
);

it("全部 989 个旧指纹及对应核心内容保持不变，旧行号可正确迁移", () => {
  const byId = new Map(rows.map((row) => [row.id, row]));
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
  expect(legacyIds).toHaveLength(989);
  legacyIds.forEach((id, index) => {
    const row = byId.get(id);
    expect(row, id).toBeDefined();
    expect(
      createHash("sha256")
        .update(fields.map((field) => row[field]).join("\x1f"))
        .digest("hex")
        .slice(0, 12),
    ).toBe(id);
    expect(row.legacyId).toBe(index + 1);
  });
});
