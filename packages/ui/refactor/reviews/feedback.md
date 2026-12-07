# Review — lane: feedback

- 审查对象：`src/components/empty`、`spin`、`skeleton`、`result`、`highlight`
- 审查者：独立 reviewer（全新上下文，以代码为准，不信任交接单）
- 交接单：`refactor/handoffs/feedback.md`
- 审查日期：Phase 2（review 轮）

## 取证命令与结果

| 命令                                                                                                                             | 结果                                                                                                                                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npx tsc --noEmit 2>&1 \| grep -E "src/components/(empty\|spin\|skeleton\|result\|highlight)" \|\| echo no-own-tsc-errors`       | `no-own-tsc-errors`；另跑全包 `npx tsc --noEmit` 无任何输出（exit 0）                                                                                                                                    |
| `npx vitest run src/components/empty src/components/spin src/components/skeleton src/components/result src/components/highlight` | Test Files 5 passed (5) / Tests 36 passed (36)                                                                                                                                                           |
| `npm run build`（vite lib + tsc build）                                                                                          | 成功；抽查 lane 所用全部类（`bg-surface/70`、`bg-line-soft`、`bg-mark`、`text-brand-deep`、`min-h-[280px]`、`h-[20px]`、`text-[20px]`、`w-1/3`、`rounded-[4px]` 等 17 项）均已在 `dist/style.css` 中生成 |
| grep 硬编码色 / window / document / any（5 目录）                                                                                | 无命中                                                                                                                                                                                                   |

## 交接单与代码一致性核对

- 文件清单 15 个、目录边界：**一致**（仅本 lane 5 目录内文件；组件只 import `react` 与 `../../lib/cx`，未触碰 `src/index.ts`/`index.css`/`theme`/`hooks`/`lib`/配置/其他 lane）。
- 公共 API（Empty/Spin/Skeleton/Result/Highlight props 形状、默认值）：与代码一致。
- 用例数（Empty 6 / Spin 9 / Skeleton 5 / Result 8 / Highlight 8 = 36）：与代码一致，vitest 实测一致。
- tsc/vitest 声称：实测一致。
- 交接单 §5 自提示（Result warning 用 `text-ink-secondary`、无 warning 令牌）：属实。
- 唯一未披露点：**Skeleton `paragraph.width` 相对 plan §2 规格被裁剪**（见 P1-1），交接单 §1 直接按实现写 `rows?`，未标注与 §2 `paragraph: {rows, width?}` 的差异。

## 审查意见

### P0

无。

### P1

`[P1] 1. src/components/skeleton/Skeleton.tsx:3-6（另见 handoffs/feedback.md §1）— API 与 plan §2 不一致：§2 规定 Skeleton 为 `paragraph: {rows, width?}`，实现仅暴露 `rows?: number`（行宽固定：普通行 100%、末行 w-2/3），`paragraph.width`缺失，且交接单未披露该规格裁剪。§2 是本 lane 规格的权威来源，antd SkeletonParagraph 亦支持`width?: number | string | Array<number|string>`— 建议：fix 阶段实现`paragraph.width`（number→百分比/px、string→类名或宽度、Array→逐行），末行 2/3 语义仅在未显式传 width 时保留；或在主流程确认裁剪 §2 后于交接单显式记录差异，避免规格悬空。补 width 对应用例（含 Array 形式）。`

`[P1] 2. src/components/spin/Spin.tsx:63-76（包裹遮罩模式）— a11y 缺口：children 层仅 `opacity-60 + pointer-events-none`，仍完整保留在可访问性树与 Tab 序中。键盘/读屏用户仍可 Tab 聚焦并激活被视觉「置灰」的按钮/链接，而指针用户被 overlay 拦截——两通道可达性不一致；且本组件无 `spinning`开关，Spin 一经渲染即为常驻 loading，该不一致是持续态而非瞬态。§7-4 要求键盘可达与 aria 正确，antd 同款行为不构成对本库规范的豁免 — 建议：包裹模式下对 children 层加`inert`（React 19 原生 boolean 属性）或 `aria-hidden`+ 焦点隔离（在无 tip 时 overlay 也宜`aria-hidden="true"`）；同步补断言（如 `expect(screen.getByRole('button')).not.toBeEnabled()`不可行时可断言`inert` 属性/`tabIndex`不可达），并保留 tip 时`role="status"` 的公告能力。`

### P2

`[P2] 3. src/components/result/Result.tsx:21 — warning 状态映射到 `text-ink-secondary`（灰），与「警告」语义不符（antd 用琥珀色）；§5/`theme`令牌集确无 warning 色，属主题层缺口，本 lane 不越界正确。建议：由主流程在`src/theme/`决策是否新增`--color-warning`（如采纳则本组件与交接单同步更新）；不采纳则建议在组件 JSDoc 中注明该映射理由。`

`[P2] 4. src/components/spin/Spin.tsx:4 — 尺寸命名 `sm|md|lg`与 antd Spin 的`small|default|large`不一致（但与本库 Button 的 sm/md/lg 语言一致）。库内一致性占优，维持现状即可；建议主流程在对外 API 文档中统一说明尺寸语言，避免消费方按 antd 直觉传`small` 失效（类型层会拦截，风险低）。`

`[P2] 5. src/components/empty/Empty.tsx:36-49 — description 仅在 `undefined`时取默认值；传`null`/`false`（ReactNode 合法值）会渲染空 `<p>`，占据 grid 单元并产生 10px gap，无法表达「纯图标」空态。建议改为仅在 `description !== undefined`（或非 null/false）时渲染 `<p>`，与 antd `description={false}` 语义对齐，并补 icon-only 用例。`

`[P2] 6. src/components/skeleton/Skeleton.tsx:22-31 与 src/components/highlight/Highlight.tsx:10 — 圆角分别用 Tailwind 默认 `rounded`（4px）与 `rounded-[4px]`，未落 §5 圆角档位（6/8/10/999px，而 @theme 目前仅暴露 `--radius-modal`）。4px 与宿主 `mark {border-radius:4px}` 视觉一致、无回归风险；此为主题层未完整暴露半径档位所致。建议主流程确认是否补全 @theme 半径档位后统一；本 lane 无需单独改动。`

`[P2] 7. 测试覆盖（§7-7 边缘态）— 五个组件的渲染/默认值/类名契约/a11y 属性（aria-hidden、role=status、aria-live）断言真实且充分；但「超长文本」类边缘（超长 description/tip/subTitle、Highlight 超长 value 多段匹配、Skeleton rows=0）与 Result/Empty 纯图标场景的联合断言未覆盖。建议各补 1 条低成本用例（如长文案不溢出换行类断言非本库职责，则以「内容完整渲染」为断言即可）。`

## 总体结论

- **无 P0、无阻塞问题**；交接单与代码高度一致，§2 API 差异仅 Skeleton `paragraph.width` 一处且属规格裁剪未披露。
- **可以进入 fix 阶段**：需处理 P1-1（Skeleton width 或规格裁剪确认）与 P1-2（Spin 包裹模式 inert/aria 隔离）；P2 酌情（其中 #3/#6 依赖主流程主题层决策，建议同步知会主流程而非仅在本 lane 内消化）。
- 取证均绿：本 lane tsc 0 错误、vitest 36/36、build 产物中 lane 所用令牌类全部生成。

## 实现记录（fix 阶段）

> fix 实现方：worker（feedback lane）。以下逐条回应 review 意见；采纳实现以 `src/components/{empty|spin|skeleton|result|highlight}` 内源码/测试为证据，未改动其他 lane 目录与 `src/index.ts`/`theme`/`hooks`/`lib`/配置文件。

### P1（全部实现）

- `[P1] 1` — **已实现**。`Skeleton.tsx` 为 `SkeletonParagraph` 补上 §2 规格的 `width?: number | string | Array<number | string>`：number→仅末行固定 px（经 inline style，避免运行时拼 Tailwind 类名导致 JIT 漏扫）、string→仅末行 CSS 宽度、Array→逐行宽度（越界/缺省行回退 100% 满宽）。**末行 w-2/3 收窄仅在未显式传 `width` 时保留**（`width === undefined && i === rows - 1` 才应用 `w-2/3`）。标量仅作用于末行的语义与 antd SkeletonParagraph 一致并在 JSDoc 说明。证据：`Skeleton.tsx` 接口/JSDoc/`resolveWidth`；`Skeleton.test.tsx` 新增 6 用例（标量 number px、标量 string CSS 长度、单行取宽、Array 逐行、Array 短于 rows 回退满宽、rows=0）。

- `[P1] 2` — **已实现**。`Spin.tsx` 包裹模式：children 层加 React 19 原生 boolean 属性 `inert`（将 children 移出 Tab 序与可访问性树，与 pointer 通道被 overlay 拦截保持一致，消除键盘/读屏可激活「视觉置灰」内容的双通道不一致）；无 tip 时 overlay 加 `aria-hidden="true"`（纯装饰，不暴露空容器），有 tip 时保留 `role="status" aria-live="polite"` 公告且不 aria-hidden。证据：`Spin.tsx` JSDoc/渲染分支；`Spin.test.tsx` 更新 1 条既有用例（断言 childrenLayer `inert`、有 tip 时 overlay 非 aria-hidden）+ 新增 2 用例（无 tip：children `[inert]` 可达性隔离 + overlay aria-hidden 无 role/aria-live；长 tip 经 status live region 完整公告）。

### P2

- `[P2] 3` — **部分处理（组件侧记录，主题层改动不越界）**。行为不变（warning → `text-ink-secondary`，§5/theme 无琥珀 warning 令牌）；已在 `Result.tsx` JSDoc 注明该映射理由与「主流程新增 `--color-warning` 时需同步更新 `STATUS_COLOR`」。主题层决策项移交主流程（超出本 lane 文件边界，不得在 `src/theme/` 落笔）。

- `[P2] 4` — **未采纳**。库内一致性占优（与 Button sm/md/lg 一致），类型层会拦截 `small` 等 antd 直觉传值（`SpinSize` 字面量联合），风险低；对外 API 文档统一说明属主流程文档职责，不在本 lane 范围。

- `[P2] 5` — **已实现**。`Empty.tsx` 改为仅在 description 为 truthy 时渲染 `<p>`：`description={false}/null` 得到纯图标空态（无空 `<p>` 占据 grid 单元与 gap），与 antd `description={false}` 语义对齐。证据：`Empty.tsx` 条件渲染 + JSDoc；`Empty.test.tsx` 新增 icon-only（false/null）用例。

- `[P2] 6` — **未采纳（无本 lane 动作）**。Skeleton `rounded`（4px）与 Highlight `rounded-[4px]` 与宿主 `mark {border-radius:4px}` 视觉一致、无回归风险；半径档位未完整暴露于 @theme 属主题层缺口，需主流程在 `src/theme/` 决策后统一，本 lane 不改动。

- `[P2] 7` — **已实现（低用例成本补边缘态）**。新增/更新：Empty 超长 description 完整渲染 + 纯图标联合断言；Spin 超长 tip 经 live region 完整公告；Result 超长 subTitle 完整渲染；Highlight 超长 value 多段匹配（30 段含 10 处匹配，全文保真）；Skeleton rows=0（仅标题条、无段落行）。

### 重跑验证摘要（fix 后）

- `npx tsc --noEmit 2>&1 | grep -E "src/components/(empty|spin|skeleton|result|highlight)"` → `no-own-tsc-errors`（本 lane 0 错误）。
- `npx vitest run src/components/empty src/components/spin src/components/skeleton src/components/result src/components/highlight` → **Test Files 5 passed (5) / Tests 48 passed (48)**（基线 36 → 48，净增 12，全绿）。
- 注：全包 `npx tsc --noEmit` 在重跑瞬间捕获到 `src/components/collapse/Collapse.test.tsx:151` 一处类型错误，属 data lane（collapse 目录）被并发 fix 修改所致，时间戳晚于本 lane 编辑且超出本 lane 文件边界；与本 lane 修改无因果关系，未触碰。
