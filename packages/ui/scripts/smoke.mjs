// 构建后冒烟检查（node 环境直接 import dist 产物）：
// 1) 所有预期导出存在 —— 同时证明 dist 可在 node 中被 import（模块顶层无 DOM 访问，
//    对 Cloudflare Pages 的构建期/静态生成场景安全）
// 2) CSS 产物存在
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const mod = await import(join(root, "dist/index.js"));

const expected = [
  "Button",
  "Tag",
  "Badge",
  "Input",
  "TextArea",
  "Select",
  "Field",
  "Card",
  "List",
  "Collapse",
  "Descriptions",
  "Modal",
  "ErrorBoundary",
  "Empty",
  "Spin",
  "Skeleton",
  "Result",
  "Highlight",
  "Pagination",
  "Tabs",
  "ConfigProvider",
  "tokens",
];

const missing = expected.filter((name) => !(name in mod));
const cssPath = join(root, "dist/style.css");

if (missing.length > 0) {
  console.error("smoke FAILED: missing exports:", missing);
  process.exit(1);
}
if (!existsSync(cssPath)) {
  console.error("smoke FAILED: dist/style.css not found");
  process.exit(1);
}
console.log(`smoke ok: ${expected.length} exports present, dist/style.css exists`);
