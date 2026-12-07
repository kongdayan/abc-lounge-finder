# nav lane 独立 review

- Lane：`nav`（Pagination、Tabs）
- 审查者：独立 reviewer（全新上下文，只读源码，未与实现者共享上下文；以代码与实测为准）
- 审查日期：2026-09-03
- 审查对象：`src/components/pagination/*`、`src/components/tabs/*`（含实现、测试、barrel），对照 `refactor/plan.md`（§2/§5/§7/§8）与 `refactor/handoffs/nav.md`

## 取证命令与结果

```
$ cd /Users/wenyankong/Projects/abc-lounge-finder/packages/ui && npx tsc --noEmit 2>&1 | grep -E "src/components/(pagination|tabs)" || echo no-own-tsc-errors
no-own-tsc-errors          # 且全包 tsc 亦为 0 错误（form lane 报错已不在，优于交接单所述状态）

$ npx vitest run src/components/pagination src/components/tabs
 Test Files  2 passed (2)
      Tests  26 passed (26)   # 每文件 13 用例，与交接单数字一致

$ npx vitest run            # 额外全量跑
 Test Files  20 passed (20)
      Tests  177 passed (177)
```

- 硬编码色值扫描（`#[0-9a-f]{3,8}`/`rgba?(`/`hsla?(`）：两组件目录 **0 命中**。
- 模块顶层 `window`/`document` 扫描：**0 命中**。
- 交接单核对：文件清单 6 个与目录实况一致；API/行为/决策描述与代码逐项吻合（详见下），仅「禁用态样式」一处描述对页码按钮不完全成立（见 P1-1）。交接单测试数字、验证结论属实。
- 文件边界：本 lane 6 个文件内引用仅 `../../lib/cx` 与 React/RTL/vitest，无跨 lane 引用；目录树中未见本 lane 文件散落他处；`src/index.ts` 中两组件导出为总 barrel 预留。**局限**：仓库根 `git status` 显示整个 `packages/` 为未跟踪目录，无法用 diff 证明「未触碰」配置与公共文件，边界核对为内容/结构层面的（基本可信）。

## 审查意见

### [P1]

**1. Pagination.tsx:145-153（页码按钮 className），对照 Pagination.tsx:100-102（idleButtonClass）— `disabled` 整组件禁用时，页码按钮缺 `disabled:opacity-45` / `disabled:cursor-not-allowed`，只有上一页/下一页带禁用态样式；交接单「禁用态 opacity-45 cursor-not-allowed」与实际不完全一致 —** 当前页码按钮（含选中页）在 `disabled` 下仅被原生 `disabled` 置灰逻辑禁点，但保持 `text-ink`/`border-line-chip` 全强度、`cursor-pointer`，视觉上仍像可点；而同一组件的前后翻页按钮同时变 45% 透明并显示 not-allowed。建议：将禁用态样式并入页码按钮（例如页码按钮 class 追加 `disabled:opacity-45`；非选中加 `disabled:cursor-not-allowed`，选中页可保留 `cursor-default`），或把 idle/页码按钮的类拼接收口为一个带 `disabled` 分支的辅助函数，统一视觉。附带说明：这不是功能/类型错误，按 §8 归 P1（样式/一致性 + 交接单表述不完整），不构成 P0。**

### [P2]

**2. Tabs.tsx:63,67 — 禁用 tab 同时含有基础 `cursor-pointer` 与分支 `cursor-not-allowed` 两条同特异性单类工具，最终光标取决于 Tailwind 生成顺序而非类串顺序，行为不可控 —** 若 `cursor-pointer` 在后则禁用 tab 显示手型光标，误导「可点」。建议：基础类改 `enabled:cursor-pointer`（或禁用分支去掉 `cursor-pointer`），与 Pagination 采用的 `enabled:`/`disabled:` 变体写法保持一致。

**3. Pagination.tsx:36-48（buildPageEntries）+ 79-96（safeCurrent 调用）— 总页数恰在 8~10 且 current 居中时，紧贴 1/末页的单个页码会被折叠进省略号（如 totalPages=8、current=4 → `1 … 3 4 5 … 8`，第 2、6、7 页无法单次点击直达），体验与 antd 连续区段有差异 —** 该输出严格符合交接单/规格的「恒显示 1、末页、当前页±1，其余省略号」公式，不算违反规格；但建议优化：仅当被隐藏页数 ≥2 时显示省略号（gap==1 时补全该页码），或 totalPages≤10 时直接采用更大的连续窗口。

**4. Tabs.tsx:39-58 — 键盘仅支持 ArrowLeft/Right，无 Home/End；且全部 tab 均顺序可聚焦（未做 roving tabindex），偏离 WAI-ARIA APG tabs 模式 —** 交接单「关键决策 6」已明示该取舍（简单模型、无焦点陷阱），方向键循环实测正常，故不阻塞；留作后续打磨：可加 Home/End 跳首/末可用 tab。

**5. Pagination.tsx:83-85（safePageSize）— `pageSize > 0 ? Math.floor(pageSize) : 10` 对 0<pageSize<1（如 0.5）会得出 0，导致 totalPages=Infinity 渲染异常 —** 属病态输入，建议防御性改为 `Math.max(1, Math.floor(pageSize))`。

**6. 测试缺口（Pagination.test.tsx / Tabs.test.tsx）— 覆盖已含渲染/交互/a11y/空态/尺寸/方向键/受控切换且断言真实，但缺三处边界用例：** ① totalPages 恰为 8/9/10 且 current 中段的省略号形态（即 P2-3 的行为，未被测试锁定）；② `activeKey=""` 受控空选中态（交接单提示 reviewer 重点核对场景，代码行为正确但无测试）；③ 整组件 `disabled` 时页码按钮视觉类（与 P1-1 相关）。建议在 fix 阶段补齐前两条低成本用例。

## 总体结论

**无 P0、无阻塞问题，可进入 fix 阶段。**

- 交接单与代码高度一致（API、行为、测试数、验证证据均属实），唯一表述不完整处为禁用态样式范围（P1-1）。
- API/受控模型、TS strict、令牌一致性、node import 安全、文件边界、a11y 主体（语义标签/aria-*/焦点环/键盘循环）均达标；26 用例全绿且为真实行为断言；本 lane 目录 tsc 零错误。
- fix 阶段建议处理：P1-1（页码按钮禁用态样式收口）+ P2 中第 2、6 条低成本项；P2-3/4/5 视实现者判断酌情。

## 实现记录（fix 阶段）

> 反馈实现者：nav lane worker（承接本 review）
> 实现范围：`src/components/pagination/*`、`src/components/tabs/*`、本 review 文件（符合 plan §6 文件边界）

### 逐条回应

**P1-1 → 已实现。** 页码按钮（含选中页）整组件 `disabled` 下补齐统一禁用态视觉：非选中页码按钮改为直接复用 `idleButtonClass`（与上一页/下一页同一套 chip 类 + `disabled:cursor-not-allowed disabled:opacity-45`，消除重复拼接）；选中页保留 `cursor-default border-brand bg-brand text-surface` 并追加 `disabled:opacity-45`。动作：`Pagination.tsx` 页码按钮 `className` 分支改造（原 `navButtonClass(isSelected ? ... : cx(...))` → 选中走带禁用变体的独立类、非选中复用 `idleButtonClass`）。证据：`src/components/pagination/Pagination.tsx`（页码 button className 与新增注释）；行为锁定见 P2-6③ 新用例。

**P2-2 → 已实现。** 禁用 tab 的 `cursor-pointer`/`cursor-not-allowed` 同特异性竞争消除：tab 基础类由裸 `cursor-pointer` 改为 `enabled:cursor-pointer`，禁用 tab 永不匹配 `:enabled` 故光标恒为 `not-allowed`，与 Pagination 的 `enabled:`/`disabled:` 变体写法一致。证据：`src/components/tabs/Tabs.tsx`（tabClass 基础类与注释）；Tabs.test.tsx「禁用 tab…（P2-2）」用例断言禁用 tab 含 `cursor-not-allowed`、可用 tab 含 `enabled:cursor-pointer`。

**P2-3 → 已实现。** `buildPageEntries` 折叠规则细化：被折叠区恰好只有 1 页时直接补全该页，否则显示省略号（新增 `pushHiddenBlock`，块长 0 忽略、1 补页、≥2 省略号）。效果：totalPages 恰在 8~10 且 current 中段时不再出现「1 … 3」式单页断点（如 8 页 current=4 → `1 2 3 4 5 … 8`）；totalPages ≤7 全部显示、大 totalPages 远端行为（含现有 100/1000 页用例的双省略号形态）均不变。证据：`src/components/pagination/Pagination.tsx`（buildPageEntries 与 doc 注释）；新边界用例锁定 8/9/10 页形态。

**P2-4 → 未采纳。** 理由：交接单「关键决策 6」已明示该取舍——简单模型、全部 tab 顺序可聚焦、无焦点陷阱；本 review 亦判其「不阻塞，留作后续打磨」，未列入 fix 建议的低成本项。引入 roving tabindex / Home-End 会改动交接单记录在案的键盘模型且需重排现有方向键用例，收益超出本 lane fix 的收敛范围。后续可作独立打磨项。

**P2-5 → 已实现。** `safePageSize` 由 `floor(pageSize)` 防御为 `Math.max(1, Math.floor(pageSize))`，消除 0<pageSize<1（如 0.5）导致 totalPages=Infinity 的病态渲染。正常整数 pageSize 行为不变。证据：`src/components/pagination/Pagination.tsx`（safePageSize 行与注释）。

**P2-6 → 已实现（①②③ 三处补齐）。**

- ① totalPages 恰为 8/9/10 且 current 中段的省略号形态：新增 Pagination.test.tsx「totalPages 恰为 8/9/10…（P2-3 行为，review P2-6①）」用例（断言按钮序列与省略号数量，8 页补 2、9/10 页双省略号）。
- ② 受控 `activeKey=""` 空选中态：新增 Tabs.test.tsx「受控 activeKey=""…（P2-6②）」用例（无选中、无 tabpanel、点击触发 onChange 但不切换，activeKey 更新后生效）。
- ③ 整组件 `disabled` 时页码按钮视觉类：新增 Pagination.test.tsx「disabled 时页码按钮带统一禁用态视觉…（P1-1/P2-6③）」用例（选中页含 `disabled:opacity-45`+`cursor-default`，非选中含 `disabled:opacity-45`+`disabled:cursor-not-allowed`+chip/hover 类）。

### 验证重跑摘要

```
$ npx tsc --noEmit 2>&1 | grep -E "src/components/(pagination|tabs)" || echo no-own-tsc-errors
no-own-tsc-errors            # 全包 tsc --noEmit 亦 0 错（exit 0）

$ npx vitest run src/components/pagination src/components/tabs
 Test Files  2 passed (2)
      Tests  29 passed (29)   # 26 → 29（新增 3 用例：P2-6①②③）

$ npx vitest run（额外全量）
 Test Files  20 passed | 1 failed (21)   # 唯一失败文件为 src/components/button/__scratch_key.test.tsx
      Tests  180 passed | 2 failed (182) # 该 scratch 文件为 button lane 遗留实验（fireEvent 不模拟原生按钮 Enter/Space 默认激活），与本 lane 无关、超出本 lane 文件边界；排除该文件后：20 passed (20) / 180 passed (180)
```

结论：nav lane 实现闭环完成，P1-1 与 P2-2/3/5/6 已落实并有新用例锁定；P2-4 因与交接单既有取舍冲突而未采纳（理由如上）。
