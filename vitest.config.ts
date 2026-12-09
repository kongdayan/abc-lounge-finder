import { defineConfig } from "vitest/config";

// 站点测试范围仅限本应用 src（组件库 @abc-lounge/ui 的测试在其包内独立运行）。
export default defineConfig({
  resolve: { dedupe: ["react", "react-dom"] },
  test: {
    server: { deps: { inline: ["@abc-lounge/ui"] } },
    include: ["src/**/*.test.{ts,tsx,mjs}"],
  },
});
