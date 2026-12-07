# overlay lane 独立 review

- lane: `overlay`（Modal / ErrorBoundary）
- 审查者: 独立 reviewer（全新上下文，未参与实现；以代码为准）
- 审查范围: `src/components/modal`、`src/components/error-boundary`（只读）+ `refactor/handoffs/overlay.md` 核验
- 日期: 2025（Phase 2）

## 取证命令与结果摘要

```
$ cd packages/ui && npx tsc --noEmit 2>&1 | grep -E "src/components/(modal|error-boundary)" || echo no-own-tsc-errors
no-own-tsc-errors
（另跑全包 npx tsc --noEmit：exit 0，无任何报错）

$ cd packages/ui && npx vitest run src/components/modal src/components/error-boundary
 Test Files  2 passed (2)
      Tests  15 passed (15)
（--reporter=verbose 枚举：Modal 10 用例 + ErrorBoundary 5 用例，全部 ✓，与交接单数字一致）
```

补充静态取证：

- 组件实现文件（含 index.ts）内无 hex/rgba 硬编码色值、无 `any`、无 `window.`/`document.` 顶层访问（tests 内的 jsdom window/document 属测试环境，不违反 node import 安全）。
- `tsconfig.json` `strict: true`；`vitest.config.ts` 未开 `globals`，测试文件显式 `afterEach(cleanup)`，与交接单决策 5 相符。

## 交接单与代码一致性核验

逐条比对 `handoffs/overlay.md` 与实现：

- API 表面（ModalProps / ErrorBoundaryProps 字段、默认值、`ReactElement` 返回）一致。
- Modal 行为（closed 渲染 null、遮罩类名与 `bg-mask`、对话框 `role="dialog" aria-modal="true"` + `bg-surface border-line rounded-modal shadow-modal` + `max-h-[calc(100dvh-40px)] overflow-auto`、Esc/焦点陷阱/焦点归还复用 `src/hooks`、mask mousedown target 判定、title header 与关闭按钮样式、FOCUS_RING、footer/width 语义）全部与代码相符。
- ErrorBoundary 行为（getDerivedStateFromError / componentDidCatch 仅调 onError 不写 console.error / fallback > fallbackRender > 内置兜底 / reset）相符；内置兜底文案、字号、色令牌、`.chip-button` 同款重试按钮（未 import Button）相符。
- 文件清单与目录实况一致：`modal/`（Modal.tsx、Modal.test.tsx、index.ts）、`error-boundary/`（ErrorBoundary.tsx、ErrorBoundary.test.tsx、index.ts），无多余文件。
- 测试数量与交接单一致（15 个），命令输出与交接单「验证证据」一致。
- 局限说明：仓库中 `packages/` 整体未纳入 git（`git status` 仅 `?? packages/`），无法从 VCS 独立证明「未触碰 src/index.ts / src/index.css / src/theme/ / src/hooks/ / src/lib/ / 配置文件 / 其他 lane」；静态检视本 lane 目录内容干净，import 仅指向 `../../hooks/*`、`../../lib/cx`（预置公共模块），未发现越界写入痕迹。

**结论：交接单与代码一致，无失实/夸大 → 无 P0。**

## Review 意见

无阻塞问题（无 P0）；下述 P1 建议在 fix 阶段处理，P2 酌情。

`[P1] 1. src/components/modal/Modal.tsx:82-83（及 :64-65）— 无 title 时对话框没有 accessible name。`role="dialog" aria-modal="true"`的弹层在`title`缺省（或空串、纯空白串）时既不设`aria-label`也不设`aria-labelledby`，而 WAI-ARIA 要求 dialog 具备可访问名称；title 是可选 prop，title-less 是 v1 支持的形态，该形态下读屏只会读出无名的 "dialog"，同时还没有关闭按钮（见 P2-2），处境更差。建议：给 v1 API 补一个可访问名称通道（如可选 `ariaLabel`或`ariaLabelledBy` prop，透传到 dialog），或至少在文档/注释中把「提供 title 或显式名称」列为无标题用法的前置条件；fix 阶段若加 prop 需同步主流程的 barrel 类型导出与交接单 API 清单。

`[P1] 2. src/components/modal/Modal.test.tsx:102-126（配合 src/hooks/useFocusTrap.ts）— 「焦点陷阱」核心行为未被测试，且无焦点内容时陷阱不生效。现有用例只断言打开后焦点移入对话框、关闭后归还触发元素；Tab 到尾元素回绕首元素、Shift+Tab 从首元素回绕到末元素这些「困在弹窗内」的关键行为没有用例。另一 edge：当 title-less 且 children 不含任何可聚焦元素时，`useFocusTrap`的`getFocusable()`为空 → 初始不移焦、Tab 被`preventDefault`，焦点停留在背景元素上，背景内容仍可被 Tab 到达（aria-modal 不阻止真实键盘 Tab），与「焦点陷阱」规格不符。建议：① 本 lane 补 Tab 循环/Shift+Tab 回绕的真实断言（`fireEvent.keyDown(document,{key:"Tab"})`后断言`document.activeElement`）；② 无焦点内容场景由 Modal 自身收敛——给对话框加 `tabIndex={-1}`，并在 open 且容器无可聚焦子元素时把焦点移到对话框本身（纯 Modal.tsx 内即可实现，无需改 hook）；若判定应改 `src/hooks/useFocusTrap`，该文件属主流程范围，需协调主流程而非由本 lane 直接修改。

`[P2] 3. src/components/modal/Modal.tsx:87-103 — 无 title 时无任何常显关闭按钮。` 交接单提示 1 属实：title-less Modal 仅能靠 Esc / maskClosable 关闭，对指针用户不友好（且读屏无名，见 P1-1）。建议在 v1 内为无 title 态也渲染右上关闭按钮（header 可仅含按钮），或补 `closable` 类开关；如维持现状，应在交接单/文档明示 title-less 用法局限。

`[P2] 4. src/components/error-boundary/ErrorBoundary.tsx:24-50 — 内置兜底无 role="alert"/live region，错误发生后焦点也不迁移。` 子树抛错属例外事件：点击触发错误的场景下，错误后原聚焦元素被卸载，焦点常落到 `<body>`，读屏/键盘用户得不到任何「界面已切换为错误态」的提示。建议内置兜底容器加 `role="alert"`（或 aria-live polite）；`reset` 恢复后把焦点归还给错误前元素或移入新渲染内容（可用模块级 ref 记录 caught 前的 `document.activeElement`，EB 文件内即可完成）。

`[P2] 5. src/components/error-boundary/ErrorBoundary.tsx:41,63-66,81 — 非 Error 类型的 throw 处理不足。` 状态类型与 `fallbackRender` 签名把捕获物标注为 `Error`，但 React 边界实际会捕获任意 throw（字符串/对象）；此时内置兜底 `error.message` 为 undefined（错误信息空白），`fallbackRender` 收到的也不是 `Error` 实例。建议 state 记录 `unknown`，内置兜底用 `error instanceof Error ? error.message : String(error)` 收敛展示，避免消费方误用 `.message`。

`[P2] 6. src/components/error-boundary/ErrorBoundary.tsx:70-73 — 重试按钮视觉与宿主既有 `.retry-button` 不一致。` 现有站点 `.retry-button` 是品牌绿填充（border/bg `#2f7051`/`#f0f8f2`、白/绿字 700），新内置兜底用的是中性 chip（`border-line-chip` + `bg-surface` + `text-ink` 600），与「视觉参照现有 .empty-state / .retry-button」的交接单表述存在观感落差，且「重试」属主要操作，弱化显示不利于引导。建议改用 primary 语义（`bg-brand text-white hover:bg-*` 或对齐 Button primary 变体）；如与 basic lane 的 Button 完成后再统一样式，需在 fix 记录里注明。

`[P2] 7. src/components/modal/Modal.tsx:64-65,87-103 — title 为纯空白字符串时行为怪异。` `hasTitle` 只排除 `undefined/null`，`title="   "` 会渲染空标题 header + 关闭按钮，并把 aria-labelledby 指向内容为空的 h2（有效果等于无名的 dialog + 多余头部）。建议 hasTitle 与 stringTitle 的 trim 判定统一（空白 title 视同无 title），或显式不渲染空白标题头。

`[P2] 8. src/components/modal/Modal.tsx:79 — 与原 .modal 的 max-height 上限（720px）不一致。` 宿主 `.modal` 为 `max-height: min(720px, calc(100dvh - 40px))`，新实现仅 `max-h-[calc(100dvh-40px)]`，超高视口下对话框可接近满屏高，与原站视觉有差异（交接单/计划未声明该上限，属视觉一致性打磨项）。如确认 v1 不还原 720px 上限，建议在交接单补记。

`[P2] 9. src/components/error-boundary/ErrorBoundary.test.tsx:17,34-51,54-70 等 — 测试脚手架健壮性。` ① 模块级 `let shouldThrow` 跨用例共享，若中间用例失败会连锁影响后续用例；② `vi.spyOn(console,"error")` 的 `mockRestore` 只在用例正常结束时执行，断言失败时 mock 泄漏到同文件后续用例（vitest 未开 restoreMocks）；③ 建议把共享状态与 spy 清理收敛进 `beforeEach`/`afterEach`（或 try/finally），提高失败可诊断性。不属功能缺陷，属测试工程打磨。

`[P2] 10. src/components/modal/Modal.tsx:67-70 — maskClosable 使用 onMouseDown 的边界语义。` 交接单决策 3 的理由（避免对话框内选中文本拖出后误关闭）成立，但副作用是：在遮罩上按下鼠标即关闭，不等同 antd 的 click 语义（按下后拖拽到别处释放也关闭）。多数场景按下遮罩即意图关闭，影响很小；如要与 antd 完全一致可考虑 mousedown 记录起点 + mouseup 判定，v1 维持现状可接受，仅记录。

## 总体结论

- 交接单与实现一致、无夸大失实；API/类型/令牌/测试/节点安全各项核对通过。
- **无 P0，可进入 fix 阶段**：建议先处理 P1-1（dialog 可访问名称）与 P1-2（焦点陷阱测试补齐 + 无可聚焦内容时的兜底聚焦，注意 hook 归属主流程需协调），P2 按第 3、4、5、6 条优先级酌情实现。
- 验证基线（本 lane）：tsc 无 own 错误 + 15 用例全过，复现成功。

## 实现记录（fix 阶段）

> 承接方：overlay lane worker（fix 第 3 段）· 逐条回应 review 意见；未采纳项附理由。
> 文件边界：仅改动 `src/components/modal`、`src/components/error-boundary` 与本文档；交接单/`src/hooks`/主流程文件超出本 lane 边界未动。

### 逐条处理

| 意见  | 处理               | 动作摘要                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | 证据（文件）                                                                                                                    |
| ----- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| P1-1  | 实现               | 给 `ModalProps` 增加 `ariaLabel?: string`（透传 dialog `aria-label`，优先级高于 title 推导命名）；无 title / 空白 title 用法必须以 `title` 或 `ariaLabel` 提供可访问名称，已在 prop JSDoc 与 Modal 顶部注释写明前置条件。命名逻辑：`ariaLabel ?? trim(title)` → `aria-label`；否则非字符串 title → `aria-labelledby`（useId 指向 h2）。                                                                                                                                                | `src/components/modal/Modal.tsx`；新增用例「无 title 时可用 ariaLabel 提供对话框可访问名称」                                    |
| P1-2  | 实现               | ① 本 lane 补真实断言：`fireEvent.keyDown(document,{key:"Tab"/Shift+Tab})` 后断言 `document.activeElement` 在首/末元素间回绕；另补「无可聚焦正文（仅关闭按钮）时打开焦点进入对话框、Tab 不逃逸」用例。② 焦点落点收敛由 Modal 自身完成：对话框加 `tabIndex={-1}` 并在 open 且容器无可聚焦元素时把焦点移到对话框本身（纯 Modal.tsx 内 effect，未改 `src/hooks/useFocusTrap`，遵守 lane 边界）；配合 P2-3 的常显关闭按钮，打开态 `getFocusable()` 实际不会为空，兜底 effect 为防御性保留。 | `src/components/modal/Modal.tsx`（tabIndex、兜底 effect）、`Modal.test.tsx`（新增回绕/空内容聚焦用例）                          |
| P2-3  | 实现               | title-less 态也常显右上关闭按钮（`justify-end` 行，无 title 时无下边框），指针用户可关；不再存在「只能 Esc/mask 关闭」的无 title 形态。                                                                                                                                                                                                                                                                                                                                                | `src/components/modal/Modal.tsx`；新增用例「无 title 时也渲染右上角关闭按钮」                                                   |
| P2-4  | 实现               | 内置兜底容器加 `role="alert"`（错误发生后读屏主动播报，不依赖焦点迁移）；类组件记录 `componentDidCatch` 时仍存活的活动元素（排除 body），reset 成功后经 `componentDidUpdate` 校验 `isConnected` 后归还焦点。                                                                                                                                                                                                                                                                           | `src/components/error-boundary/ErrorBoundary.tsx`；新增用例「错误由点击触发时 reset 后焦点归还给出错前的触发元素」              |
| P2-5  | 实现               | 边界捕获物统一按 `unknown` 处理：state 用显式 `hasError` 标志（防 falsy 抛出物 0/""/false 误判），`getDerivedStateFromError`/`componentDidCatch` 收 `unknown`；`fallbackRender` 与 `onError` 的 error 参数改为 `unknown`（比 @types/react 的 `Error` 标注更贴近 React 真实行为，避免消费方误用 `.message`）；内置兜底展示用 `error instanceof Error ? error.message : String(error)` 收敛。注：该签名是公共 API 变更，需主流程同步交接单 §API 清单（超出本 lane 文件边界）。           | `src/components/error-boundary/ErrorBoundary.tsx`；新增用例「非 Error 抛出物默认兜底收敛展示」「fallbackRender 收到任意抛出物」 |
| P2-6  | 实现               | 重试按钮改为 primary 语义（`border/bg-brand text-surface`，hover `brand-deep`，与 Button primary 变体同款令牌，未跨 lane import Button）；内联在 EB 文件内自包含。                                                                                                                                                                                                                                                                                                                     | `src/components/error-boundary/ErrorBoundary.tsx`                                                                               |
| P2-7  | 实现               | `hasTitle` 与 stringTitle 统一 trim 判定：空白/空字符串 title 视同无 title，不再渲染空 h2 头、不再让 `aria-labelledby` 指向空节点。                                                                                                                                                                                                                                                                                                                                                    | `src/components/modal/Modal.tsx`；新增用例「空白字符串标题视同无标题」                                                          |
| P2-8  | 未采纳             | 维持 `max-h-[calc(100dvh-40px)]`，未还原宿主 `.modal` 的 `min(720px, …)` 上限：720px 上限未出现在 plan/交接单规格中，属视觉一致性取舍，需要主流程与产品侧确认后再落（且 `min()` + Tailwind arbitrary 值的产物需主流程在样式侧验证）。建议主流程在交接单补记该差异。                                                                                                                                                                                                                    | —（记录待主流程确认）                                                                                                           |
| P2-9  | 实现               | EB 测试脚手架收敛进 `beforeEach`（`shouldThrow=true` 复位 + `console.error` spy）与 `afterEach`（cleanup + `vi.restoreAllMocks()`），断言失败也不会把 mock/共享状态泄漏给后续用例。                                                                                                                                                                                                                                                                                                    | `src/components/error-boundary/ErrorBoundary.test.tsx`                                                                          |
| P2-10 | 未采纳（接受现状） | 维持 mousedown + target 判定（交接单决策 3 理由成立：避免框内选文拖出误关）。按下遮罩即关闭与 antd 精确 click 语义的差异影响极小；如需严格对齐可改 mousedown 记起点 + mouseup 判定，v1 不做，仅记录。                                                                                                                                                                                                                                                                                  | —（记录）                                                                                                                       |

### 交接主流程备忘（本 lane 文件边界外，未改动）

- `ModalProps` 新增 `ariaLabel?: string`；title-less/空白 title 形态要求 title 或 ariaLabel 提供可访问名称。
- `Modal` 无 title 态现在常显右上关闭按钮；对话框带 `tabIndex={-1}` 与无可聚焦元素时的自聚焦兜底。
- `ErrorBoundaryProps.fallbackRender` / `onError` 的 error 参数类型由 `Error` 放宽为 `unknown`；内置兜底容器含 `role="alert"`，重试按钮为品牌绿 primary 语义。
- 建议主流程同步更新 `refactor/handoffs/overlay.md` 的 API 清单与行为要点。

### fix 阶段验证证据（重跑）

```
$ cd packages/ui && npx tsc --noEmit 2>&1 | grep -E "src/components/(modal|error-boundary)" || echo no-own-tsc-errors
no-own-tsc-errors
（另跑全包 npx tsc --noEmit：exit 0，无任何报错）

$ cd packages/ui && npx vitest run src/components/modal src/components/error-boundary
 Test Files  2 passed (2)
      Tests  23 passed (23)

$ cd packages/ui && npx vitest run
 Test Files  20 passed (20)
      Tests  216 passed (216)
```
