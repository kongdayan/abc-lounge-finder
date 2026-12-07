// 校验 public/lounges.json 与 lounges.meta.json 的完整性：
// 记录数下限、必填字段、三字码格式、id 唯一、与 meta 的记录数/哈希一致。
// 构建与 CI 都会运行，防止手工改坏数据后被发布。
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const REQUIRED_FIELDS = [
  "continent",
  "country",
  "city",
  "airport",
  "code",
  "name",
  "terminal",
  "departureType",
  "securityType",
];
// directions（位置指引）在上游允许为空，单独按字符串校验
const MIN_RECORDS = 100;

function fail(message) {
  console.error(`validate-data: ${message}`);
  process.exit(1);
}

const raw = readFileSync(join(root, "public/lounges.json"), "utf8");
let rows;
try {
  rows = JSON.parse(raw);
} catch (error) {
  fail(`lounges.json 不是合法 JSON: ${error.message}`);
}
if (!Array.isArray(rows)) fail("lounges.json 顶层必须是数组");
if (rows.length < MIN_RECORDS) fail(`记录数只有 ${rows.length}，低于下限 ${MIN_RECORDS}`);

const ids = new Set();
rows.forEach((row, index) => {
  const nth = `第 ${index + 1} 条`;
  REQUIRED_FIELDS.forEach((field) => {
    if (typeof row[field] !== "string" || !row[field].trim()) fail(`${nth} 缺少字段 ${field}`);
  });
  if (typeof row.directions !== "string") fail(`${nth} directions 不是字符串`);
  for (const opt of ["businessHours", "boardingGate", "childrenPolicy", "serviceNote"]) {
    if (row[opt] !== undefined && typeof row[opt] !== "string") {
      fail(`${nth} ${opt} 不是字符串`);
    }
  }
  if (
    row.facilities !== undefined &&
    (!Array.isArray(row.facilities) || row.facilities.some((item) => typeof item !== "string"))
  ) {
    fail(`${nth} facilities 必须是字符串数组`);
  }
  if (!/^[A-Za-z0-9]{3}$/.test(row.code)) fail(`${nth} 机场代码非法: ${row.code}`);
  if (typeof row.id !== "string" || !row.id) fail(`${nth} 缺少 id`);
  if (ids.has(row.id)) fail(`id 重复: ${row.id}`);
  ids.add(row.id);
  if (typeof row.searchText !== "string" || !row.searchText.includes(row.code.toLowerCase())) {
    fail(`${nth} searchText 异常`);
  }
});

const meta = JSON.parse(readFileSync(join(root, "public/lounges.meta.json"), "utf8"));
if (meta.records !== rows.length) {
  fail(`meta.records (${meta.records}) 与实际记录数 (${rows.length}) 不一致`);
}
const digest = createHash("sha256").update(raw, "utf8").digest("hex");
if (meta.sha256 !== digest) fail("meta.sha256 与数据文件内容不一致");

console.log(`validate-data: ${rows.length} 条记录校验通过 (sha256=${digest.slice(0, 12)}…)`);
