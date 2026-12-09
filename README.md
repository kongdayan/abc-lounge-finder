# 全球机场贵宾厅查询

一个基于 TypeScript、React 与自研 `@abc-lounge/ui` 组件库的纯静态查询网站，用于快速检索国内与境外机场贵宾厅，支持多渠道与多卡种权益，支持移动端 PWA 离线使用。

线上地址：

- https://lounge.anserlabs.com
- https://abc-lounge-finder.pages.dev

## 界面预览

以下为 v3.0.0 实拍截图：品牌升级为「全球机场贵宾厅查询」，共收录 1,833 间贵宾厅，覆盖 697 座机场（国内 176 座 / 境外 521 座）。桌面端搜索栏与范围、我的卡片筛选同行展示，1440×760 笔记本首屏可完整展示 3 张卡片。

|                              桌面端首页：范围 / 我的卡片与多维筛选                              |                                   拼音检索：东京贵宾厅内联详情与渠道 / 适用卡徽章                                   |
| :---------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------------------: |
| ![v3.0.0 桌面端首页，展示范围与我的卡片筛选及国内龙腾贵宾厅](docs/screenshots/desktop-home.png) | ![输入 dongjing 检索东京贵宾厅，展开内联详情并展示龙腾与农行 Visa 徽章](docs/screenshots/desktop-search-detail.png) |

移动端：输入三字码 `HKG` 查询香港贵宾厅，范围与我的卡片筛选始终可见，卡片展示龙腾 / 农行 Visa 徽章及设施图标。

<p align="center">
  <img src="docs/screenshots/mobile-search.png" alt="v3.0.0 移动端 HKG 三字码查询，展示范围与我的卡片筛选、龙腾与农行 Visa 徽章及设施图标" width="320" />
</p>

## 功能

- **快速检索**：支持按城市、机场、机场三字码、贵宾厅名称、位置指引、营业时间与设施关键词搜索；**支持拼音搜索**（如 `dongjing` 命中「东京」，拼音索引在构建期预生成、异步加载，不影响首屏）
- **范围与我的卡片**：全部 / 国内 / 境外；全部卡种 / 农行 Visa（境外）。港澳台归入境外；农行 Visa 只显示 `cards` 包含 `abc-visa` 的记录，区域/国家/城市等选项同步收窄。卡片选择（含切回全部）保存在本机；显式 URL 筛选与旧分享链接（如 `?q=HKG`）优先，不会覆盖个人偏好
- **渠道与卡种标志**：卡片用轻量徽章展示龙腾与适用卡种；`src/data/programs.ts` 集中配置渠道（预留悦途）及卡种，新增展示项无需修改卡片组件。预留渠道不代表已接入数据
- **多维级联筛选**：支持按区域、国家/地区、城市、机场三字码、出发类型、安检类型筛选；分享链接里的筛选值会在数据更新失效时自动清除
- **营业时间与设施高亮**：
  - 未展开卡片直接展示**营业时间**、**登机口提示**与统一排列的 5 项核心设施图标（**淋浴 / WiFi / 酒水饮料 / 吸烟室 / 残疾人通道**），收费项统一以**琥珀金 + `¥`** 标识；桌面悬停、手机轻触弹出提示且不误触展开
  - 顶栏结果操作区提供 **“设施高亮”多选下拉面板**（20 项全量胶囊平铺，本地持久化）：仅作置前醒目高亮，**不过滤隐藏其他贵宾厅**；移动端自动切换为底部浮层（Bottom Sheet）
- **卡片内联详情**：展开展示机场/航站楼/安检/出发/营业时间/登机口、位置指引（支持**一键复制信息**）、全量设施与餐食标签、儿童政策及服务须知；含“暂时关闭”的贵宾厅自动高亮提醒
- **收藏夹**：本地持久化保存（基于核心字段的内容指纹 `id`，不受数据排序或扩展字段更新影响），支持仅看收藏、一键收起全部
- **意见反馈**：点击顶栏「意见反馈」，通过站内接口（`/api/feedback`，Cloudflare Pages Function + KV）直接提交，失败时回退到邮件客户端
- **更新日志**：点击顶栏「更新日志」，合并展示内置日志（`src/data/changelog.ts`）与 GitHub Releases（本地缓存 30 分钟），离线 PWA 也能正常查看
- **数据透明**：页脚展示**数据截至时间与来源链接**，并附第三方免责声明

## 目录结构

```text
packages/ui/                自研组件库（@abc-lounge/ui：Button/Input/Select/Card/Collapse/Modal 等）
src/components/
  TopBar.tsx                顶栏：标题 + 数据概览 + 更新日志/意见反馈按钮
  SearchPanel.tsx           查询条件面板容器
  SearchBar.tsx             搜索框（支持一键清空）+ 移动端「筛选」折叠开关
  ProgramFilters.tsx        范围与卡片筛选（移动端始终可见）
  FilterGrid.tsx            六个筛选下拉/输入
  ResultMeta.tsx            结果统计行（找到 N 条 + 设施高亮/收藏/收起全部/清空）
  ServiceFilterDropdown.tsx 「设施高亮」20 项多选下拉面板（移动端底部浮层）
  LoungeList.tsx            结果列表容器（加载/错误/空状态/分页）
  LoungeCard.tsx            单张贵宾厅卡片（营业时间/登机口 + 统一设施图标 + 收藏）
  LoungeDetail.tsx          卡片内联详情（位置指引一键复制 + 设施餐食 + 儿童政策 + 服务须知）
  FacilityIcons.tsx         设施图标徽章（桌面悬停 / 手机轻触 Tips + 收费 ¥ 标识）
  FeedbackDialog.tsx        意见反馈弹窗（站内接口提交，邮件兜底）
  ReleaseNotesDialog.tsx    更新日志弹窗（内置日志 + GitHub Releases 合并渲染）
  Footer.tsx                页脚：数据时效/来源 + 免责声明
  ErrorBoundary.tsx         全局错误边界
src/data/
  programs.ts               渠道与卡种元数据
  changelog.ts              内置版本更新日志（离线可读）
src/lib/
  facilities.ts             设施图标映射、收费识别、20 项高亮服务配置与本地持久化
  filters.ts                筛选标签/级联/匹配/失效值校验逻辑
  url-state.ts              URL 与查询状态双向同步
  card-preference.ts        本地卡片偏好（URL 优先且不覆盖偏好）
  favorites.ts              收藏持久化（内容指纹 id + 旧数字 id 迁移）
  pinyin-index.ts           预生成拼音索引的异步加载与匹配（浏览器不加载拼音库）
  github.ts                 GitHub Releases 拉取 + 缓存
  constants.ts              PAGE_SIZE / 邮箱 / 仓库名等常量
functions/api/
  feedback.ts               反馈接收 Pages Function（KV 存储 + 限流 + 校验）
scripts/
  update-lounges.py         龙腾接口数据同步、增量详情拉取、安全熔断与 Markdown 对比报告
  validate-data.mjs         数据完整性与哈希校验
  generate-static.mjs       构建后生成精简数据、拼音索引、静态列表、站点地图与 SW 预缓存清单
  pinyin-builder.mjs        构建/开发期共享拼音索引生成器（pinyin-pro 仅为开发依赖）
```

## 数据与自动同步

数据来自两个龙腾权益源，均使用 `categoryType=SL`：

| 权益源         | tenantCode | proCode        | 范围                   | 渠道         | 适用卡种               |
| -------------- | ---------- | -------------- | ---------------------- | ------------ | ---------------------- |
| 农行 Visa 境外 | `1184`     | `SL1184003001` | `overseas`（含港澳台） | `dragonpass` | `['abc-visa']`         |
| 龙腾国内全量   | 空字符串   | 空字符串       | `domestic`（中国大陆） | `dragonpass` | `[]`（未绑定特定卡种） |

**国内全量不表示任意银行卡都可使用**，实际使用资格与次数以发卡行及渠道权益为准。当前国内/境外/总记录数、各源机场数和最后成功同步时间以 `public/lounges.meta.json` 为准。升级前境外快照为 **989 间 / 521 座机场**。

每个权益源在 `scripts/update-lounges.py` 的 `SOURCES` 中配置，境外权益沿用原逻辑读取两类列表（保留港澳台网点），国内只读取 `domesticList`、并发拉取与执行熔断。新增权益源需添加配置及源数据适配，不会凭展示配置自动生成权益。

数据文件位于：

- `public/lounges.json`：全量贵宾厅数据
- `public/lounges.meta.json`：逐权益源来源链接、记录数、机场数、SHA-256 哈希与更新时间

每条记录的 `id` 由核心 10 字段计算内容指纹（前 12 位），不随行序或扩展字段变化，确保本地收藏长期稳定指向同一间贵宾厅。`scope`、`channels`、`cards` 不参与指纹计算；原 989 条记录还保留固定的 `legacyId`，用于扩容/重排后迁移最早版本的数字收藏。`src/lib/legacy-fingerprints.test.json` 固定保存升级前的 989 个指纹，回归测试逐条检查核心内容与原行号映射。

详情缓存按机场/名称/航站楼/出发类型/安检类型匹配；同名歧义组仅在列表字段的完整多重集未变且详情齐全时整组复用。仅对新增/缺失/变化的详情发请求，默认并发 `8`，允许范围 `1–12`（`--workers`）；请求失败或响应截断会中止，保留原快照。

### 本地检查与更新数据

仅检查上游是否有更新（退出码 `2` 表示发现变更，`0` 表示无变化）：

```bash
npm run check-data
```

增量更新数据（复用未变动贵宾厅的详情缓存，仅对新增/变动项拉取详情）：

```bash
npm run update-data
npm run build
```

如需全量刷新所有贵宾厅的营业时间与设施详情，或输出对比报告：

```bash
python3 scripts/update-lounges.py --refresh-details --diff-out diff.md
```

脚本按权益源独立熔断：境外至少 `800` 条 / `400` 座机场，国内至少 `200` 条 / `140` 座机场；任一源记录数下降超过 `15%` 时中止，避免新增源掩盖旧源缩水。`--allow-large-drop` 仅豁免下降比例，不豁免绝对下限、API/详情失败或字段错误。首次从旧格式升级还检查所有旧指纹仍然存在。全部源通过后才写入数据与元信息，`--check` 不修改快照。

### 每周自动巡检与提 PR

`.github/workflows/data-check.yml` 每周一 `09:00 UTC`（北京时间周一 `17:00`）自动执行（也支持手动 `workflow_dispatch`）：

1. 拉取龙腾最新数据并生成增删/更名/字段变更对比报告；
2. 无数据变化则直接退出；有变化时运行 `node scripts/validate-data.mjs` 校验；
3. 自动推送到 `chore/update-lounges` 分支并创建/更新 Pull Request，PR 描述即本次完整对比报告。

> 需在 GitHub 仓库 **Settings → Actions → General → Workflow permissions** 中勾选 **Allow GitHub Actions to create and approve pull requests**。

### 数据完整性校验

```bash
node scripts/validate-data.mjs
```

校验全量与逐范围记录数下限、必填与扩展字段类型、`scope/channels/cards`、国内地理信息、旧行号唯一性、三字码格式、`id` 唯一性、各源计数，以及 `lounges.meta.json` 的记录数与 SHA-256 一致性。

## 反馈接口

`functions/api/feedback.ts` 部署为 `/api/feedback`（Cloudflare Pages Function）：

- POST JSON `{ content, contact, context }`，校验长度后写入 Cloudflare KV（binding `FEEDBACK`，见 `wrangler.jsonc`）
- 同一 IP 60 秒限提交一次
- 命令行查看反馈：
  ```bash
  npx wrangler kv key list --namespace-id 30e256df9cf84b6b9e3407842e42966b --remote
  npx wrangler kv key get "<key>" --namespace-id 30e256df9cf84b6b9e3407842e42966b --remote
  ```

## 访问统计（Cloudflare Web Analytics）

`public/_headers` 已在 CSP 中放行 `https://static.cloudflareinsights.com` 与 `https://cloudflareinsights.com`，支持以下任一方式零改造开启统计（可查看每日 UV/PV 与国家/地区分布）：

1. **推荐（一键开启）**：在 Cloudflare Dashboard → **Workers & Pages → `lounge-finder` → Metrics** 点击 **Enable Web Analytics**。
2. **环境变量注入**：在 Cloudflare Pages 环境变量中配置 `VITE_CF_ANALYTICS_TOKEN`，`vite.config.ts` 会在构建时自动注入探针脚本。

## 开发与部署

```bash
# 安装依赖
npm install

# 启动本地开发服务（自动构建 @abc-lounge/ui）
npm run dev

# 运行单元测试（vitest）
npm test

# 代码规范、格式与类型检查
npm run lint
npx prettier --check .
npx tsc --noEmit

# 生产构建（含组件库、静态列表与 SW 预缓存清单注入）
npm run build
```

线上站点托管在 Cloudflare Pages（项目名 **`lounge-finder`**），已绑定本仓库 `main` 分支自动构建部署；合并 PR 到 `main` 后约 1 分钟自动更新至 `https://lounge.anserlabs.com`。

## 技术栈

- TypeScript / React 19 / Vite 7
- `@abc-lounge/ui`（npm workspace 本地组件库）
- Vitest / ESLint / Prettier
- Cloudflare Pages（Pages Functions + KV + Web Analytics）

## SEO / iOS 兼容 / 离线（PWA）

- 构建时由 `scripts/generate-static.mjs` 自动生成与注入：
  - `dist/lounges.json`：省略冗余 `searchText`，客户端加载时按同步脚本的原规则补全一次；`public/lounges.json` 与元信息保持原样，兼容每周校验和同步工作流
  - `dist/pinyin-index.json`：按原字段和转换规则预生成的紧凑拼音索引，异步加载且安装 SW 时预缓存；`npm run dev` 通过 Vite 中间件按需内存生成，数据变化后重新生成
  - `dist/lounges.html`：全量贵宾厅静态列表页，供搜索引擎收录与无 JS 环境浏览
  - `dist/sitemap.xml`：站点地图（主域名 `https://lounge.anserlabs.com`）
  - `dist/sw.js`：自动扫描并注入本次构建的 `dist/assets/*.{js,css}` 到 `PRECACHE_URLS`，同时根据资源清单与数据内容生成动态 `CACHE` 版本号，实现**首次访问后即可完整离线查询**（含拼音搜索）
- iOS 适配：`viewport-fit=cover`、`env(safe-area-inset-*)` 刘海屏/底部横条安全区、Apple PWA Meta、移动端输入框 `16px` 防自动缩放
- `public/_headers` 提供 CSP 安全头，并对 `/sw.js`、`/lounges.json`、`/lounges.meta.json`、`/pinyin-index.json` 设置 `Cache-Control: no-cache`，确保恢复联网后自动更新至最新版本

## License

MIT
