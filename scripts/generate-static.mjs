// 构建后运行：读取 public/lounges.json，生成
//   dist/lounges.json  —— 剔除冗余 searchText 的紧凑数据（不修改 public 源数据）
//   dist/pinyin-index.json —— 预生成拼音索引，浏览器无需加载拼音库或计算
//   dist/lounges.html  —— 全量贵宾厅静态列表（供搜索引擎收录 / 无 JS 环境浏览）
//   dist/sitemap.xml   —— 站点地图
//   dist/sw.js         —— 注入本次构建的 JS/CSS 预缓存清单，实现首次访问即完整离线可用
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildPinyinIndex } from "./pinyin-builder.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const origin = "https://lounge.anserlabs.com";

const lounges = JSON.parse(readFileSync(join(root, "public/lounges.json"), "utf8"));
const compactLounges = lounges.map(({ searchText: _searchText, ...lounge }) => lounge);
writeFileSync(join(dist, "lounges.json"), JSON.stringify(compactLounges));
writeFileSync(join(dist, "pinyin-index.json"), JSON.stringify(buildPinyinIndex(lounges)));

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const rows = [...lounges]
  .sort(
    (a, b) =>
      a.code.localeCompare(b.code) ||
      a.city.localeCompare(b.city, "zh-Hans-CN") ||
      a.name.localeCompare(b.name, "zh-Hans-CN"),
  )
  .map((lounge) => {
    const cell = (value, fallback = "—") => escapeHtml(value) || fallback;
    return [
      "<tr>",
      `<td class="code">${cell(lounge.code)}</td>`,
      `<td>${cell(lounge.country)}</td>`,
      `<td>${cell(lounge.city)}</td>`,
      `<td>${cell(lounge.airport)}</td>`,
      `<td>${cell(lounge.terminal)}</td>`,
      `<td class="name">${cell(lounge.name)}</td>`,
      `<td>${cell(lounge.securityType)}</td>`,
      `<td>${cell(lounge.departureType)}</td>`,
      `<td class="directions">${cell(lounge.directions, "暂无位置指引")}</td>`,
      "</tr>",
    ].join("");
  })
  .join("\n");

const html = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#2f7051" />
    <meta
      name="description"
      content="全球机场贵宾厅完整列表（国内 + 境外）：${lounges.length} 间贵宾厅，含机场三字码、航站楼、安检类型、出发类型与位置指引。"
    />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="canonical" href="${origin}/lounges.html" />
    <title>全球机场贵宾厅完整列表 - 全球机场贵宾厅查询</title>
    <style>
      body {
        margin: 0;
        background: #f4f1ea;
        color: #19231f;
        font-family: Inter, system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
      }
      .wrap {
        max-width: 1200px;
        margin: 0 auto;
        padding: 24px 16px 64px;
      }
      h1 {
        font-size: 26px;
        margin: 0 0 8px;
      }
      .hint {
        color: #64706b;
        margin: 0 0 20px;
        line-height: 1.7;
      }
      .hint a {
        color: #2f7051;
        font-weight: 600;
      }
      .table-wrap {
        overflow-x: auto;
        border: 1px solid #d9dfd9;
        border-radius: 8px;
        background: #fff;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        font-size: 14px;
        min-width: 900px;
      }
      th,
      td {
        padding: 9px 12px;
        text-align: left;
        border-bottom: 1px solid #edf1ee;
        vertical-align: top;
        white-space: nowrap;
      }
      td.directions {
        white-space: normal;
        min-width: 220px;
      }
      thead th {
        position: sticky;
        top: 0;
        background: #2f7051;
        color: #fff;
        font-size: 13px;
      }
      tbody tr:nth-child(even) {
        background: #f7f9f6;
      }
      .code {
        font-weight: 700;
        color: #115f3c;
      }
      .name {
        font-weight: 600;
      }
      footer {
        margin-top: 16px;
        color: #8a9690;
        font-size: 13px;
      }
    </style>
  </head>
  <body>
    <div class="wrap">
      <h1>全球机场贵宾厅完整列表</h1>
      <p class="hint">
        共 ${lounges.length} 间贵宾厅。需要搜索或筛选？请使用
        <a href="/">主站</a>（支持按城市、机场、三字码、贵宾厅名称搜索）。
      </p>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>三字码</th>
              <th>国家/地区</th>
              <th>城市</th>
              <th>机场</th>
              <th>航站楼</th>
              <th>贵宾厅</th>
              <th>安检类型</th>
              <th>出发类型</th>
              <th>位置指引</th>
            </tr>
          </thead>
          <tbody>
${rows}
          </tbody>
        </table>
      </div>
      <footer>数据来源：龙腾权益网点（国内 + 境外）。本站为第三方查询工具，权益以发卡行、渠道官方说明及机场现场为准。</footer>
    </div>
  </body>
</html>
`;

writeFileSync(join(dist, "lounges.html"), html);

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${origin}/</loc>
  </url>
  <url>
    <loc>${origin}/lounges.html</loc>
  </url>
</urlset>
`;

writeFileSync(join(dist, "sitemap.xml"), sitemap);

// 注入本次构建的静态资源到 dist/sw.js：保证首次访问安装 SW 后即可离线加载完整页面与数据
const assetsDir = join(dist, "assets");
const assetUrls = existsSync(assetsDir)
  ? readdirSync(assetsDir)
      .filter((name) => /\.(?:js|css)$/i.test(name))
      .sort()
      .map((name) => `/assets/${name}`)
  : [];

const precacheUrls = [
  "/",
  "/manifest.webmanifest",
  "/favicon.svg",
  "/lounges.json",
  "/lounges.meta.json",
  "/pinyin-index.json",
  ...assetUrls,
];

const swPath = join(dist, "sw.js");
if (existsSync(swPath)) {
  // 数据每周更新时，即使 JS/CSS 文件名不变，也必须触发新 SW 安装与完整预缓存。
  const hash = createHash("sha256").update(precacheUrls.join("|"));
  for (const file of ["lounges.json", "lounges.meta.json", "pinyin-index.json"]) {
    hash.update(readFileSync(join(dist, file)));
  }
  const buildHash = hash.digest("hex").slice(0, 8);
  const swSource = readFileSync(swPath, "utf8")
    .replace(/const CACHE = "[^"]+";/, `const CACHE = "abc-lounge-${buildHash}";`)
    .replace(
      /const PRECACHE_URLS = \[[^\]]*\];/,
      `const PRECACHE_URLS = ${JSON.stringify(precacheUrls)};`,
    );
  writeFileSync(swPath, swSource);
}

console.log(
  `[generate-static] wrote compact dist/lounges.json, dist/pinyin-index.json, dist/lounges.html (${lounges.length} lounges, ${(html.length / 1024).toFixed(0)}KB), dist/sitemap.xml, and injected ${assetUrls.length} precache assets into dist/sw.js`,
);
