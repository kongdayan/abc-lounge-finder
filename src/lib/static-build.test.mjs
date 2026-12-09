import { execFileSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { buildPinyinIndex } from "../../scripts/pinyin-builder.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const lounges = JSON.parse(readFileSync(join(root, "public/lounges.json"), "utf8"));
const overseasSample = lounges.find((row) => row.scope === "overseas");
const domesticSample = lounges.find((row) => row.scope === "domestic");
if (!overseasSample || !domesticSample) {
  throw new Error("静态构建测试需要真实的国内和境外样本");
}
// 从本地快照按范围选取真实样本，不依赖记录排序或上游是否可访问。
const rows = [overseasSample, domesticSample];
let fixture;
let swSource;

function build() {
  execFileSync(process.execPath, [join(fixture, "scripts/generate-static.mjs")]);
  return readFileSync(join(fixture, "dist/sw.js"), "utf8");
}

beforeAll(() => {
  fixture = mkdtempSync(join(tmpdir(), "abc-lounge-static-test-"));
  for (const dir of ["scripts", "public", "dist/assets"])
    mkdirSync(join(fixture, dir), { recursive: true });
  symlinkSync(join(root, "node_modules"), join(fixture, "node_modules"), "dir");
  for (const file of ["generate-static.mjs", "pinyin-builder.mjs"]) {
    cpSync(join(root, "scripts", file), join(fixture, "scripts", file));
  }
  cpSync(join(root, "public/sw.js"), join(fixture, "dist/sw.js"));
  writeFileSync(join(fixture, "public/lounges.json"), JSON.stringify(rows));
  writeFileSync(join(fixture, "dist/lounges.meta.json"), JSON.stringify({ records: rows.length }));
  writeFileSync(join(fixture, "dist/assets/app.js"), "/* fixture */");
  writeFileSync(join(fixture, "dist/assets/app.css"), "/* fixture */");
  // 模拟 Vite 从 public 复制的完整数据，构建后必须覆盖。
  cpSync(join(fixture, "public/lounges.json"), join(fixture, "dist/lounges.json"));
  swSource = build();
});

afterAll(() => {
  if (fixture) rmSync(fixture, { recursive: true, force: true });
});

describe("static data build", () => {
  it("仅移除 searchText，保持源数据、字段和记录顺序，生成同规则拼音与完整预缓存", () => {
    const compact = JSON.parse(readFileSync(join(fixture, "dist/lounges.json"), "utf8"));
    expect(compact).toEqual(rows.map(({ searchText: _searchText, ...row }) => row));
    expect(JSON.parse(readFileSync(join(fixture, "public/lounges.json"), "utf8"))).toEqual(rows);
    expect(JSON.parse(readFileSync(join(fixture, "dist/pinyin-index.json"), "utf8"))).toEqual(
      buildPinyinIndex(rows),
    );
    for (const url of [
      "/lounges.json",
      "/pinyin-index.json",
      "/lounges.meta.json",
      "/assets/app.js",
      "/assets/app.css",
    ]) {
      expect(swSource).toContain(JSON.stringify(url));
    }
    const staticPage = readFileSync(join(fixture, "dist/lounges.html"), "utf8");
    expect(staticPage).toContain(rows[0].code);
    expect(staticPage).toContain("全球机场贵宾厅");
    expect(staticPage).toContain("龙腾权益网点（国内 + 境外）");
    expect(compact.some((row) => row.scope === "domestic")).toBe(true);
    expect(compact.some((row) => row.cards.includes("abc-visa"))).toBe(true);
    expect(readFileSync(join(fixture, "dist/sitemap.xml"), "utf8")).toContain("/lounges.html");
  });

  it("相同输入生成相同 SW，只有数据变化也会更换缓存版本", () => {
    expect(build()).toBe(swSource);
    const changed = rows.map((row) => ({ ...row, city: "测试城市" }));
    writeFileSync(join(fixture, "public/lounges.json"), JSON.stringify(changed));
    const updated = build();
    expect(updated.match(/const CACHE = "([^"]+)"/)[1]).not.toBe(
      swSource.match(/const CACHE = "([^"]+)"/)[1],
    );
    expect(JSON.parse(readFileSync(join(fixture, "dist/pinyin-index.json"), "utf8"))).toEqual(
      buildPinyinIndex(changed),
    );
  });
});

// 执行真实 SW 脚本；只模拟浏览器的 CacheStorage 和生命周期事件。
function serviceWorker(source) {
  const handlers = new Map();
  const storage = new Map();
  const origin = "https://lounge.test";
  const key = (request) =>
    new URL(typeof request === "string" ? request : request.url, origin).href;
  const fetch = vi.fn(async (request) => {
    const url = new URL(typeof request === "string" ? request : request.url, origin);
    return new Response(
      JSON.stringify(url.pathname === "/lounges.json" ? rows : { t1: "dongjing" }),
    );
  });
  const cache = {
    match: async (request) => storage.get(key(request))?.clone(),
    put: async (request, response) => {
      storage.set(key(request), response.clone());
    },
    addAll: async (urls) => {
      for (const url of urls) await cache.put(url, await fetch(url));
    },
  };
  runInNewContext(source, {
    self: {
      location: { origin },
      addEventListener: (type, handler) => handlers.set(type, handler),
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
    },
    caches: { open: async () => cache, match: cache.match },
    fetch,
    URL,
    Response,
  });
  const install = async () => {
    let done;
    handlers.get("install")({
      waitUntil: (promise) => {
        done = promise;
      },
    });
    await done;
  };
  const request = (path) => {
    let response;
    const tasks = [];
    handlers.get("fetch")({
      request: { url: `${origin}${path}`, method: "GET", mode: "cors" },
      respondWith: (promise) => {
        response = promise;
      },
      waitUntil: (promise) => tasks.push(promise),
    });
    return { response, updated: Promise.all(tasks) };
  };
  return { install, request, fetch, storage, origin };
}

describe("offline pinyin search cache", () => {
  it("构建产物在安装时预缓存拼音，首次离线请求直接命中", async () => {
    const sw = serviceWorker(swSource);
    await sw.install();
    expect(sw.storage.has(`${sw.origin}/pinyin-index.json`)).toBe(true);
    sw.fetch.mockRejectedValue(new Error("offline"));
    const { response, updated } = sw.request("/pinyin-index.json");
    expect(await (await response).json()).toEqual({ t1: "dongjing" });
    await updated;
  });

  it("国内/境外完整数据及卡种映射在安装后可离线读取", async () => {
    const sw = serviceWorker(swSource);
    await sw.install();
    sw.fetch.mockRejectedValue(new Error("offline"));
    const { response, updated } = sw.request("/lounges.json");
    const offline = await (await response).json();
    expect(offline).toEqual(rows);
    expect(offline.some((row) => row.scope === "domestic" && row.cards.length === 0)).toBe(true);
    expect(offline.some((row) => row.scope === "overseas" && row.cards.includes("abc-visa"))).toBe(
      true,
    );
    await updated;
  });

  it("public SW 同样立即返回旧索引，并通过 waitUntil 在后台更新", async () => {
    const sw = serviceWorker(readFileSync(join(root, "public/sw.js"), "utf8"));
    await sw.install();
    let resolveNetwork;
    sw.fetch.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveNetwork = resolve;
        }),
    );
    const first = sw.request("/pinyin-index.json");
    expect(await (await first.response).json()).toEqual({ t1: "dongjing" });
    resolveNetwork(new Response(JSON.stringify({ t1: "daban" })));
    await first.updated;
    sw.fetch.mockRejectedValue(new Error("offline"));
    const offline = sw.request("/pinyin-index.json");
    expect(await (await offline.response).json()).toEqual({ t1: "daban" });
    await offline.updated;
  });
});
