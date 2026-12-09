import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

it("多源同步器通过离线缓存、指纹、去重和失败熔断回归", () => {
  expect(() =>
    execFileSync(
      "python3",
      [fileURLToPath(new URL("../../scripts/test_update_lounges.py", import.meta.url))],
      { stdio: "pipe" },
    ),
  ).not.toThrow();
});
