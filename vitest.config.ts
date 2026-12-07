import { defineConfig } from "vitest/config";

// 站点测试范围仅限本应用 src（组件库 @abc-lounge/ui 的测试在其包内独立运行）。
export default defineConfig({
  test: {
    include: ["src/**/*.test.{ts,tsx,mjs}"],
  },
});
