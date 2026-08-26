# 农行贵宾厅查询

一个基于 TypeScript 和 React 的静态查询网站，用于快速检索农业银行境外机场贵宾厅列表。

线上地址：

- https://abc-lounge.anserlabs.com
- https://abc-lounge-finder.pages.dev

## 功能

- 支持按城市、机场、机场三字码、贵宾厅名称和位置指引关键词搜索；**支持拼音搜索**（如 `dongjing` 命中「东京」，拼音索引延迟构建、单独分包，不影响首屏）
- 支持按区域、国家/地区、城市、机场代码、出发类型、安检类型筛选；分享链接里的筛选值会在数据更新失效时自动清除
- 卡片内联展开详情，多厅对比不跳动；支持收藏、仅看收藏、收起全部
- 意见反馈：点击顶栏「意见反馈」，通过站内接口（`/api/feedback`，Cloudflare Pages Function + KV）直接提交，失败时回退到邮件客户端
- 更新日志：点击顶栏「更新日志」，从 GitHub Releases 自动拉取（本地缓存 30 分钟）；**发新 Release 即可，无需改代码**
- 页脚展示**数据截至时间与来源链接**，并附第三方免责声明
- 数据以静态 JSON 加载，适合 Cloudflare Pages 托管

## 页面组件

出问题时可以直接用这些名字定位：

```text
src/components/
  TopBar.tsx            顶栏：标题 + 数据概览 + 更新日志/意见反馈按钮
  SearchPanel.tsx       查询条件面板容器
  SearchBar.tsx         搜索框 + 移动端「筛选」折叠开关
  FilterGrid.tsx        六个筛选下拉/输入
  ResultMeta.tsx        结果统计行（找到 N 条 + 收藏/收起全部/清空）
  LoungeList.tsx        结果列表容器（加载/错误/空状态/分页）
  LoungeCard.tsx        单张贵宾厅卡片（内联展开 + 收藏）
  LoungeDetail.tsx      卡片内联详情（机场/航站楼/安检/位置指引）
  FeedbackDialog.tsx    意见反馈弹窗（站内接口提交，邮件兜底）
  ReleaseNotesDialog.tsx 更新日志弹窗（GitHub Releases + 轻量 markdown）
  Footer.tsx            页脚：数据时效/来源 + 免责声明
  ErrorBoundary.tsx     全局错误边界，渲染错误时兜底
src/lib/
  filters.ts            筛选标签/级联/匹配/失效值校验逻辑
  url-state.ts          URL 与查询状态双向同步
  favorites.ts          收藏持久化（内容指纹 id + 旧数字 id 迁移）
  pinyin-index.ts       拼音索引构建与匹配（动态加载 pinyin-pro）
  github.ts             Releases 拉取 + 缓存
  useFocusTrap.ts       弹窗焦点陷阱与焦点归还
  constants.ts          PAGE_SIZE / 邮箱 / 仓库名等常量
functions/api/
  feedback.ts           反馈接收 Pages Function（KV 存储 + 限流 + 校验）
```

## 数据

当前数据来自 `农业银行贵宾厅列表.xlsx` 中的 `贵宾厅境外机场清单` 工作表，共 1028 条记录。

生成后的数据文件位于：

```text
public/lounges.json
```

`public/lounges.meta.json` 记录最近一次成功更新的入口页、附件 URL、工作表、记录数和内容哈希；前端页脚会展示其中的更新时间。

每条记录的 `id` 是**内容指纹**（全部字段哈希的前 12 位），不随上游表格行序变化，收藏可以长期稳定指向同一间贵宾厅。旧版本的数字收藏（行号）会在首次加载时自动迁移。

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

此外，`.github/workflows/data-check.yml` 每周一自动运行 `check-data`：发现上游更新时创建 Issue 提醒（已有同标题的未处理提醒时不重复创建）。

### 数据完整性校验

```bash
node scripts/validate-data.mjs
```

校验记录数下限、必填字段、三字码格式、id 唯一性、与 `lounges.meta.json` 的记录数/哈希一致性。CI 每次运行，防止手工改坏数据后被发布。

## 反馈接口

`functions/api/feedback.ts` 部署为 `/api/feedback`（Cloudflare Pages Function）：

- POST JSON `{ content, contact, context }`，校验长度后写入 KV（binding `FEEDBACK`，命名空间已在账户内创建，见 `wrangler.jsonc`）
- 同一 IP 60 秒限提交一次
- 查看反馈：`npx wrangler kv key list --binding FEEDBACK` / `npx wrangler kv key get <key> --binding FEEDBACK`

## 开发

安装依赖：

```bash
npm install
```

启动本地开发服务：

```bash
npm run dev
```

运行单元测试（vitest，覆盖筛选/收藏/URL 状态/拼音索引）：

```bash
npm test
```

生产构建：

```bash
npm run build
```

部署到 Cloudflare Pages：

```bash
npm run deploy
```

默认 Pages 项目名为 `abc-lounge-finder`，配置见 `wrangler.jsonc`（含 `FEEDBACK` KV 绑定）。

## 技术栈

- TypeScript
- React
- Vite
- vitest
- Cloudflare Pages（Pages Functions + KV）

## SEO / 离线（PWA）

- 构建时由 `scripts/generate-static.mjs` 额外生成：
  - `dist/lounges.html`：全量贵宾厅静态列表页，供搜索引擎收录和无 JavaScript 环境浏览（`index.html` 的 noscript 中也有入口）
  - `dist/sitemap.xml`：站点地图，配合 `public/robots.txt` 提交给搜索引擎
- `index.html` 包含 favicon、theme-color、Open Graph meta 和 JSON-LD（WebSite + SearchAction）结构化数据
- `public/_headers` 提供 CSP 等安全响应头（JSON-LD 内联脚本以 sha256 哈希放行）
- PWA：`public/manifest.webmanifest` + `public/sw.js`（Service Worker）
  - 页面导航和数据文件（`lounges.json` / `lounges.meta.json`）：network-first（4 秒超时），机场弱网/离线时尽快回退缓存
  - 静态资源：cache-first + 后台更新
  - 图标提供 192/512 PNG（含 maskable）与 `apple-touch-icon`，兼容 iOS 添加到主屏幕
  - 仅在 production 构建中注册（见 `src/main.tsx`）

## License

MIT
