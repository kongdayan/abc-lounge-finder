import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

/** 可选：配置 VITE_CF_ANALYTICS_TOKEN 时自动注入 Cloudflare Web Analytics 探针；
 *  若在 Cloudflare Pages 控制台已一键开启 Web Analytics，无需再配置此变量。 */
function cloudflareAnalyticsPlugin(): Plugin {
  return {
    name: "cloudflare-web-analytics",
    transformIndexHtml(html) {
      const token = process.env.VITE_CF_ANALYTICS_TOKEN?.trim();
      if (!token) return html;
      return {
        html,
        tags: [
          {
            tag: "script",
            attrs: {
              defer: true,
              src: "https://static.cloudflareinsights.com/beacon.min.js",
              "data-cf-beacon": JSON.stringify({ token }),
            },
            injectTo: "body",
          },
        ],
      };
    },
  };
}

export default defineConfig({
  plugins: [react(), cloudflareAnalyticsPlugin()],
  resolve: {
    dedupe: ["react", "react-dom"],
  },
  // @abc-lounge/ui 以构建产物（dist ESM + CSS）被 workspace 链接消费：
  // 排除出依赖预构建，使其作为普通文件被 watch（ui 包 rebuild 后 HMR 即时生效），
  // 同时避免 dev 与 build 之间的缓存不一致。
  optimizeDeps: {
    exclude: ["@abc-lounge/ui", "@abc-lounge/ui/css"],
  },
});
