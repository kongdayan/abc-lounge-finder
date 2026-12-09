// 校验 public/lounges.json 与 lounges.meta.json 的完整性：
// 记录数下限、必填字段、三字码格式、id 唯一、与 meta 的记录数/哈希一致。
// 构建与 CI 都会运行，防止手工改坏数据后被发布。
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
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
const MIN_RECORDS = 1000;

function fail(message) {
  throw new Error(`validate-data: ${message}`);
}

export function validateData(
  raw,
  meta,
  limits = { total: MIN_RECORDS, domestic: 200, overseas: 800 },
) {
  let rows;
  try {
    rows = JSON.parse(raw);
  } catch (error) {
    fail(`lounges.json 不是合法 JSON: ${error.message}`);
  }
  if (!Array.isArray(rows)) fail("lounges.json 顶层必须是数组");
  if (rows.length < limits.total) fail(`记录数只有 ${rows.length}，低于下限 ${limits.total}`);

  const ids = new Set();
  const legacyIds = new Set();
  const scopes = { domestic: 0, overseas: 0 };
  rows.forEach((row, index) => {
    if (!row || typeof row !== "object" || Array.isArray(row))
      fail(`第 ${index + 1} 条不是记录对象`);
    const nth = `第 ${index + 1} 条`;
    REQUIRED_FIELDS.forEach((field) => {
      if (typeof row[field] !== "string" || !row[field].trim()) fail(`${nth} 缺少字段 ${field}`);
    });
    if (!(row.scope === "domestic" || row.scope === "overseas")) fail(`${nth} scope 非法`);
    scopes[row.scope]++;
    if (
      !Array.isArray(row.channels) ||
      row.channels.length === 0 ||
      row.channels.some((channel) => !["dragonpass", "yuetu"].includes(channel)) ||
      new Set(row.channels).size !== row.channels.length
    )
      fail(`${nth} channels 非法`);
    if (
      !Array.isArray(row.cards) ||
      row.cards.some(
        (card) => typeof card !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(card),
      ) ||
      new Set(row.cards).size !== row.cards.length
    )
      fail(`${nth} cards 非法`);
    if (row.scope === "domestic" && (row.continent !== "亚洲" || row.country !== "中国")) {
      fail(`${nth} 国内机场地理信息非法`);
    }
    if (row.scope === "overseas" && row.country === "中国")
      fail(`${nth} 境外地理信息缺少港澳台细分`);
    if (row.cards.includes("abc-visa") && row.scope !== "overseas")
      fail(`${nth} 农行 Visa 范围非法`);
    if (row.legacyId !== undefined) {
      if (!Number.isInteger(row.legacyId) || row.legacyId < 1 || legacyIds.has(row.legacyId)) {
        fail(`${nth} legacyId 非法或重复`);
      }
      legacyIds.add(row.legacyId);
    }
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
    // FIELDS 顺序中 name 位于 terminal 之前；保持与 Python 的核心 10 字段一致。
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
    const fingerprint = createHash("sha256")
      .update(fields.map((field) => row[field]).join("\x1f"))
      .digest("hex")
      .slice(0, 12);
    if (row.id !== fingerprint) fail(`${nth} id 与核心内容指纹不符`);
    if (ids.has(row.id)) fail(`id 重复: ${row.id}`);
    ids.add(row.id);
    if (typeof row.searchText !== "string" || !row.searchText.includes(row.code.toLowerCase())) {
      fail(`${nth} searchText 异常`);
    }
  });

  if (scopes.domestic < limits.domestic || scopes.overseas < limits.overseas)
    fail("国内/境外记录数低于各自安全下限");

  if (meta.records !== rows.length) {
    fail(`meta.records (${meta.records}) 与实际记录数 (${rows.length}) 不一致`);
  }
  if (!Array.isArray(meta.sources) || meta.sources.length < 2) fail("缺少多源元信息");
  for (const source of meta.sources) {
    const subset = rows.filter(
      (row) =>
        row.scope === source.scope &&
        row.channels.includes(source.channel) &&
        (!source.card || row.cards.includes(source.card)),
    );
    if (
      source.records !== subset.length ||
      source.airports !== new Set(subset.map((row) => row.code)).size
    ) {
      fail(`权益源 ${source.id} 记录数/机场数与数据不符`);
    }
  }
  const digest = createHash("sha256").update(raw, "utf8").digest("hex");
  if (meta.sha256 !== digest) fail("meta.sha256 与数据文件内容不一致");
  return { rows: rows.length, scopes, digest };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const raw = readFileSync(join(root, "public/lounges.json"), "utf8");
    const meta = JSON.parse(readFileSync(join(root, "public/lounges.meta.json"), "utf8"));
    const { rows, scopes, digest } = validateData(raw, meta);
    console.log(
      `validate-data: ${rows} 条记录（国内 ${scopes.domestic} / 境外 ${scopes.overseas}）校验通过 (sha256=${digest.slice(0, 12)}…)`,
    );
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
