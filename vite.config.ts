import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { buildPinyinIndex } from "./scripts/pinyin-builder.mjs";

/** 开发期按需生成索引并在内存复用；源数据变化后，下次请求重新生成。 */
function devPinyinIndexPlugin(): Plugin {
  return {
    name: "dev-pinyin-index",
    apply: "serve",
    configureServer(server) {
      const dataPath = resolve(server.config.publicDir, "lounges.json");
      let indexPromise: Promise<string> | undefined;
      const invalidate = (path: string) => {
        if (path === dataPath) indexPromise = undefined;
      };
      server.watcher.add(dataPath);
      server.watcher.on("all", (_event, path) => invalidate(path));
      server.middlewares.use((request, response, next) => {
        if (request.url?.split("?")[0] !== `${server.config.base}pinyin-index.json`) {
          return next();
        }
        if (request.method !== "GET" && request.method !== "HEAD") return next();
        indexPromise ??= readFile(dataPath, "utf8")
          .then((source) => JSON.stringify(buildPinyinIndex(JSON.parse(source))))
          .catch((error) => {
            indexPromise = undefined;
            throw error;
          });
        void indexPromise.then((body) => {
          response.setHeader("Content-Type", "application/json; charset=utf-8");
          response.setHeader("Cache-Control", "no-cache");
          response.end(request.method === "HEAD" ? undefined : body);
        }, next);
      });
    },
  };
}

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
  plugins: [react(), cloudflareAnalyticsPlugin(), devPinyinIndexPlugin()],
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
