# @abc-lounge/ui 组件库重构总计划

> 状态：**已确认**（plan 阶段）
> 位置：`/Users/wenyankong/Projects/abc-lounge-finder/packages/ui`（monorepo-ready 独立包，后续整体移入 monorepo 的 `packages/` 下）
> 包名：`@abc-lounge/ui`

## 1. 目标与边界

- 基于 **ant-design 组件模型**（API 约定、组件划分）设计一个高度可用的 React 组件库；
- **保持现有风格**：设计令牌 1:1 提取自 `abc-lounge-finder/src/styles.css`（见 §5）；
- 技术栈：**React 19 + TypeScript（strict）+ Tailwind CSS v4**；
- **重构为需要编译执行的包**：消费方 import 构建产物（`dist/index.js` ESM + `dist/style.css` + `dist/index.d.ts`），不消费源码；
- **Cloudflare**：解释为组件库运行于 **Cloudflare Pages 部署上下文**（现项目 `wrangler pages deploy`）。约束：纯浏览器端 UI 库，无 Node/Worker 专用 API，模块顶层无 `window`/`document` 访问（构建期 node 环境可安全 import，由 smoke 脚本验证）；
- 原文「重构和苹果」解释为 **重构 + 测试/打磨**（单测 + 交互/可访问性打磨）。

v1 共 **20 个组件 + ConfigProvider/tokens**，覆盖现有站点全部 UI 形态并补齐 antd 常用基础件。
v2 候选（本次不做）：Drawer、Dropdown、Tooltip、DatePicker、Table、完整 Form 校验框架、TreeSelect、暗色主题、i18n。

## 2. 组件清单（v1）与 antd 映射

| 组件           | antd 对应                    | API 要点（v1）                                                                                                                                                                              | 现有项目参照                                      |
| -------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Button         | Button                       | `type: "primary"\|"default"\|"text"`，`size: "sm"\|"md"\|"lg"`，`icon`，`loading`，`disabled`，`block`。primary=实心绿 `.chip-button.primary`；default=白底描边 `.chip-button`；text=无边框 | `.chip-button` / `.retry-button` / `.icon-button` |
| Tag            | Tag                          | `color: "default"\|"brand"\|"danger"`，`closable`，`onClose`；pill 圆角                                                                                                                     | `.badge` / `.release-tag`                         |
| Badge          | Badge                        | `count`，`showZero`，`overflowCount`，`dot`                                                                                                                                                 | `.filter-badge`                                   |
| Input          | Input                        | `prefix`，`suffix`，`size`，`allowClear`，`disabled`，`status: "default"\|"error"`                                                                                                          | `.search-box` / `.select-wrap input`              |
| TextArea       | Input.TextArea               | `rows`，`maxLength`，`showCount`，`resize`                                                                                                                                                  | `.field textarea`                                 |
| Select         | Select                       | `options: {label,value}[]`，`value`，`onChange`，`placeholder`，`allowClear`，`disabled`，`size`；自绘弹层（非原生 select 外观）                                                            | `.select-wrap`                                    |
| Field          | Form.Item（轻量版）          | `label`，`required`，`error`，`hint`，`children`；v1 不做完整校验框架（v2）                                                                                                                 | `.field`                                          |
| Card           | Card                         | `title`，`extra`，`bordered`，`size: "sm"\|"md"`，`hoverable`                                                                                                                               | `.topbar` / `.result-card` / `.search-panel`      |
| List           | List                         | `dataSource`，`renderItem`，`separator`，`empty`                                                                                                                                            | `.results` / `.info-list`                         |
| Collapse       | Collapse                     | `items: {key,label,content}[]`，`defaultActiveKey`，`accordion`；`grid-rows 0fr→1fr` 平滑展开（现有手风琴同款动画）                                                                         | `.card-detail-wrap`                               |
| Descriptions   | Descriptions                 | `items: {label,value,icon?}[]`，`column: 1\|2`，`bordered`                                                                                                                                  | `.info-list`                                      |
| Modal          | Modal                        | `open`，`onClose`，`title`，`footer`，`width`，`maskClosable`；Esc 关闭 + 焦点陷阱 + 焦点归还（复用 `src/hooks/useEscape                                                                    | useFocusTrap`）                                   | `.modal-overlay` / `.modal` / `FeedbackDialog` |
| ErrorBoundary  | （React 特性组件，antd 无）  | `fallback`，`fallbackRender`，`onError`                                                                                                                                                     | `src/components/ErrorBoundary.tsx`                |
| Empty          | Empty                        | `description`，`icon`                                                                                                                                                                       | `.empty-state`                                    |
| Spin           | Spin                         | `size`，`tip`，包裹 `children` 遮罩模式                                                                                                                                                     | 新增（加载态）                                    |
| Skeleton       | Skeleton                     | `active`，`title`，`paragraph: {rows, width?}`                                                                                                                                              | 新增（加载态）                                    |
| Result         | Result                       | `status: "success"\|"info"\|"warning"\|"error"`，`title`，`subTitle`，`extra`                                                                                                               | `dialog-note.success/.error`                      |
| Highlight      | （typography 扩展，antd 无） | `value`，`query` → 分词 `<mark>`                                                                                                                                                            | `src/components/Highlight.tsx`                    |
| Pagination     | Pagination                   | `current`，`total`，`pageSize`，`onChange`，`size`，`showSizeChanger?: false`；chip 风格页码                                                                                                | `load-more` 的进阶替代                            |
| Tabs           | Tabs                         | `items: {key,label,children}[]`，`activeKey`/`defaultActiveKey`，`onChange`，`size`；品牌绿下划线激活态                                                                                     | 新增                                              |
| ConfigProvider | ConfigProvider（v1 子集）    | `theme: Partial<Record<ColorToken,string>>` 覆盖 CSS 变量                                                                                                                                   | —                                                 |

## 3. 包结构与目录设计

```
packages/ui/
├── package.json           # name=@abc-lounge/ui, exports: "." → dist/index.js+types, "./css" → dist/style.css
├── tsconfig.json          # strict, noEmit（开发类型检查）
├── tsconfig.build.json    # 仅 src → dist/*.d.ts（emitDeclarationOnly，排除测试）
├── vite.config.ts         # lib 模式 ESM + @tailwindcss/vite；external: react*
├── vitest.config.ts       # jsdom + @testing-library/jest-dom
├── vitest.setup.ts
├── scripts/smoke.mjs      # 构建后 node 直接 import dist：验证导出与 CSS 产物存在（Cloudflare 构建期安全）
├── refactor/
│   ├── plan.md            # 本文件
│   ├── handoffs/<lane>.md # 实现方交接单（API/文件/决策/验证证据）
│   ├── reviews/<lane>.md  # 独立 review 意见（P0/P1/P2 编号）
│   └── log.md             # 闭环记录（lane 汇总）
└── src/
    ├── index.css          # @import "tailwindcss" + @theme 令牌 + reduced-motion
    ├── index.ts           # 总导出（barrel）
    ├── theme/
    │   ├── tokens.ts      # 设计令牌（TS 常量，与 @theme 一致）
    │   └── ConfigProvider.tsx
    ├── hooks/
    │   ├── useEscape.ts
    │   └── useFocusTrap.ts
    ├── lib/
    │   └── cx.ts          # className 合并
    └── components/
        ├── button/   tag/   badge/         # lane: basic
        ├── input/    select/  field/       # lane: form
        ├── card/     list/    collapse/    # lane: data
        ├── descriptions/                        # lane: data
        ├── modal/   error-boundary/            # lane: overlay
        ├── empty/   spin/    skeleton/  result/  highlight/  # lane: feedback
        ├── pagination/  tabs/                 # lane: nav
        └── <name>/
            ├── <Name>.tsx        # 组件实现
            ├── <Name>.test.tsx   # vitest 单测（同目录）
            └── index.ts          # 组件 barrel
```

## 4. 阶段划分

- **Phase 0（完成）**：现状调研、令牌提取、组件映射、sub-agent 能力确认。
- **Phase 1（进行中）**：脚手架（构建/类型/测试配置 + 主题 + 公共 hooks + 占位 barrel）→ 基线 typecheck/build 通过。
- **Phase 2（并行）**：6 条 lane 并行执行「实现 → 独立 review → 反馈实现」三段闭环（§6）。
- **Phase 3（收尾）**：全局验证（typecheck / 全量 test / build / smoke）+ README + 闭环日志汇总。

## 5. 设计令牌（提取自现有 `src/styles.css`）

| 令牌                    | 值                               | 用途                                      |
| ----------------------- | -------------------------------- | ----------------------------------------- |
| `--color-canvas`        | `#f4f1ea`                        | 页面底色                                  |
| `--color-surface`       | `#ffffff`                        | 卡片/面板表面                             |
| `--color-surface-muted` | `#f7f9f6`                        | 次级面板                                  |
| `--color-surface-hover` | `#f5fbf7`                        | 悬停底色                                  |
| `--color-ink`           | `#19231f`                        | 主文本                                    |
| `--color-ink-secondary` | `#58645f`                        | 次级文本                                  |
| `--color-ink-muted`     | `#64706b`                        | 弱文本                                    |
| `--color-ink-faint`     | `#8a9690`                        | 最弱文本/图标                             |
| `--color-brand`         | `#2f7051`                        | 品牌绿（主按钮/焦点环/强调）              |
| `--color-brand-deep`    | `#14583a`                        | 深品牌绿（成功/标题强调）                 |
| `--color-brand-code`    | `#115f3c`                        | 三字码色                                  |
| `--color-brand-wash`    | `#f0f8f2`                        | 浅品牌底                                  |
| `--color-brand-soft`    | `#edf7ef`                        | 更浅品牌底（tag/code 底）                 |
| `--color-brand-line`    | `#cfe4d6`                        | 品牌描边                                  |
| `--color-danger`        | `#d64550`                        | 危险/收藏红                               |
| `--color-danger-soft`   | `#fdf3f4`                        | 危险浅底                                  |
| `--color-mask`          | `rgba(25,35,31,.45)`             | 弹层遮罩                                  |
| `--color-line`          | `#d9dfd9`                        | 卡片描边                                  |
| `--color-line-soft`     | `#e1e7e2`                        | 浅描边                                    |
| `--color-line-input`    | `#cad3cc`                        | 输入框描边                                |
| `--color-line-strong`   | `#bfcac3`                        | 强描边                                    |
| `--color-line-chip`     | `#cbd4ce`                        | chip 描边                                 |
| `--color-mark`          | `#fee58a`                        | 搜索词高亮                                |
| `--font-sans`           | Inter + 系统 + 中文字体栈        | 字体                                      |
| `--shadow-card`         | `0 10px 28px rgba(37,47,42,.06)` | 卡片阴影                                  |
| `--shadow-panel`        | `0 16px 42px rgba(37,47,42,.08)` | 面板阴影                                  |
| `--shadow-modal`        | `0 24px 64px rgba(25,35,31,.3)`  | 弹窗阴影                                  |
| `--shadow-focus`        | `0 0 0 3px rgba(47,112,81,.12)`  | 输入框 focus 光环（`focus:shadow-focus`） |
| `--radius-*`            | 6/8/10/999px                     | 圆角档位                                  |

## 6. 多 sub-agent 并行任务拆分（Phase 2）

| Lane       | 组件                                     | 目录                   |
| ---------- | ---------------------------------------- | ---------------------- |
| `basic`    | Button, Tag, Badge                       | `components/button     | tag             | badge`   |
| `form`     | Input, TextArea, Select, Field           | `components/input      | select          | field`   |
| `data`     | Card, List, Collapse, Descriptions       | `components/card       | list            | collapse | descriptions` |
| `overlay`  | Modal, ErrorBoundary                     | `components/modal      | error-boundary` |
| `feedback` | Empty, Spin, Skeleton, Result, Highlight | `components/empty      | spin            | skeleton | result        | highlight` |
| `nav`      | Pagination, Tabs                         | `components/pagination | tabs`           |

每 lane 三段闭环（sub-agent 编排）：

1. **实现**（worker）：按 §2 API 规格 + §5 令牌实现组件与单测 → 写 `refactor/handoffs/<lane>.md`；
2. **独立 review**（reviewer，全新上下文、只读源码）：按 §7 规范审查 + 实际运行 typecheck/test 取证 → 写 `refactor/reviews/<lane>.md`（`[P0|P1|P2]` 编号意见）；
3. **反馈实现**（worker，承接 review 文件）：逐条实现 P0/P1（P2 酌情）→ 在 review 文件末尾追加「实现记录」→ 重跑验证。

**文件边界**：每 lane 只能创建/修改自己目录下的文件；`src/index.ts`、`src/theme/`、`src/hooks/`、`src/lib/`、配置文件由主流程维护（总 barrel 预先占位，避免 lane 间写冲突）。

## 7. 统一编码规范（review 依据）

1. **TS strict**：props 全部显式类型化，`export type` 导出公共类型；无 `any`。
2. **antd 风格 API**：受控优先（`value/onChange`）+ 非受控回退（`defaultValue`）；事件回调 `onXxx`；`size`/`disabled` 语义与 antd 一致。
3. **样式**：仅 Tailwind 工具类 + `@theme` 令牌（`bg-brand`、`text-ink`、`border-line`、`shadow-card`、`rounded-lg`…）；**禁止硬编码 hex**（`src/index.css` 的 @theme 除外）。
4. **a11y**：语义化标签（`button`/`dialog`/`list`…）、必要 `aria-*`（`aria-expanded`、`aria-pressed`、`role="listbox"` 等）、键盘可达、焦点环 `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand`、装饰性图标 `aria-hidden`。
5. **动效**：`transition` ≤300ms；尊重 `prefers-reduced-motion`（全局规则已在 `index.css`）。
6. **node 安全**：模块顶层不访问 `window`/`document`。
7. **测试**（vitest + @testing-library/react）：每组件覆盖渲染 / 核心交互 / a11y 属性 / 边缘态（空、禁用、超长文本）。
8. **验证**（每 lane 必跑）：`npx tsc --noEmit`（忽略其他 lane 目录报错）+ `npx vitest run <本 lane 目录>` 全绿。

## 8. review→反馈→实现 闭环协议

- review 意见格式：`[P0|P1|P2] 编号. 文件:行 — 问题 — 建议`（P0=功能/类型错误；P1=规范/一致性/a11y 缺口；P2=打磨建议）。
- 实现方必须逐条回应：已实现（附验证证据）/ 不实现（附理由），记录于 review 文件「实现记录」小节。
- 主流程在 `refactor/log.md` 汇总每条 lane 的闭环结果。
