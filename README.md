# 农行贵宾厅查询

一个基于 TypeScript 和 React 的静态查询网站，用于快速检索农业银行境外机场贵宾厅列表。

线上地址：

- https://abc-lounge.anserlabs.com
- https://abc-lounge-finder.pages.dev

## 功能

- 支持按城市、机场、机场三字码、贵宾厅名称和位置指引关键词搜索
- 支持按区域、国家/地区、城市、机场代码、出发类型、安检类型筛选
- 结果列表和详情面板联动，适合手机和桌面端快速查找
- 数据以静态 JSON 加载，适合 Cloudflare Pages 托管

## 数据

当前数据来自 `农业银行贵宾厅列表.xlsx` 中的 `贵宾厅境外机场清单` 工作表，共 1024 条记录。

生成后的数据文件位于：

```text
public/lounges.json
```

`public/lounges.meta.json` 记录最近一次成功更新的入口页、附件 URL、工作表、记录数和内容哈希。

### 更新数据

仓库内的维护器定义位于 `.codex/agents/abc-lounge-maintainer.md`。它从农行公开活动页自动发现 Excel 附件，并在表头、必填字段、机场代码与最低记录数都通过校验后，才原子更新静态数据。

先做只读检查：

```bash
npm run check-data
```

发现更新（退出码为 `2`）后写入数据：

```bash
npm run update-data
npm run build
```

下载、格式或校验失败时，维护器会退出且不会覆盖现有数据。默认来源为农行的“指定高端产品专享境外机场贵宾厅”页面；以页面所链接的最新 `.xlsx` 为准。

## 开发

安装依赖：

```bash
npm install
```

启动本地开发服务：

```bash
npm run dev
```

生产构建：

```bash
npm run build
```

部署到 Cloudflare Pages：

```bash
npm run deploy
```

默认 Pages 项目名为 `abc-lounge-finder`，配置见 `wrangler.jsonc`。

## 技术栈

- TypeScript
- React
- Vite
- Cloudflare Pages

## SEO / 离线（PWA）

- 构建时由 `scripts/generate-static.mjs` 额外生成：
  - `dist/lounges.html`：全量贵宾厅静态列表页，供搜索引擎收录和无 JavaScript 环境浏览（`index.html` 的 noscript 中也有入口）
  - `dist/sitemap.xml`：站点地图，配合 `public/robots.txt` 提交给搜索引擎
- `index.html` 包含 favicon、theme-color、Open Graph meta 和 JSON-LD（WebSite + SearchAction）结构化数据
- PWA：`public/manifest.webmanifest` + `public/sw.js`（Service Worker）
  - 页面导航和数据文件（`lounges.json`）：network-first，离线时回退到缓存
  - 静态资源：cache-first + 后台更新，机场弱网/离线环境可继续使用
  - 仅在 production 构建中注册（见 `src/main.tsx`）

## License

MIT
