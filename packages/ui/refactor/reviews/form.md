# Form Lane Review（Input / TextArea / Select / Field）

- **lane**: form（`src/components/input`、`src/components/select`、`src/components/field`）
- **审查者**: 独立 reviewer（全新 sub-agent，未参与实现，以源码/测试为准，不信任交接单）
- **审查方式**: 通读 plan.md §2/§5/§7/§8 + 三个目录全部 11 个文件 + 交接单 form.md 逐条核对；源码引用相关 tokens/useEscape/cx/index.css 交叉验证；对实现与测试文件**只读**。
- **取证命令与结果**：
  - `cd packages/ui && npx tsc --noEmit 2>&1 | grep -E "src/components/(input|select|field)"` → `no-own-tsc-errors`（本 lane 0 类型错误）
  - `cd packages/ui && npx vitest run src/components/input src/components/select src/components/field` → `Test Files 4 passed (4) / Tests 29 passed (29)`
  - 额外取证：三目录无硬编码 hex / 无 `any` / 模块顶层无 window·document（Select 的 document 仅在 `useEffect` 体内）；Tailwind 4.3.3 实测 px-[10px] 规则先于 px-[15px] 输出（见 P2-1 证据）。

---

## 总体结论

实现质量高：TS strict 干净、样式全部走 @theme 令牌、受控/非受控双路径、测试 29 例全绿且基本为真实行为断言。**无 P0 功能硬伤**；有 1 条 **P0（交接单测试覆盖描述失实）**，另有若干 P1 集中在 Field/Select 的 a11y 关联与 Select 键盘可达性，以及 TextArea showCount 的 antd 语义差异。**建议进入 fix 阶段**：P0/P1 需反馈实现逐条回应（补测试 / Select、Field a11y 完善 / showCount 语义决策）。

---

## 逐条意见

### P0（功能/类型/规范硬伤，含交接单失实）

**[P0] 1. handoffs/form.md（Input.test 条目）+ Input.test.tsx — 交接单夸大：声称 allowClear「清空+回焦（受控/非受控）」已覆盖，实际无受控清空用例，且清空未断言触发 onChange**

- 交接单写 `Input.test.tsx | 8 用例：…allowClear 清空+回焦（受控/非受控）…`，但 `Input.test.tsx` 仅两条 allowClear 用例且**都是非受控**：L42-49（defaultValue 清空+回焦）、L51-58（输入后清空）；受控用例 L35-40（value rerender）未组合 allowClear。`（受控/非受控）` 属失实。
- 且两条清空用例都未断言「触发 onChange」及事件值；onChange 仅在打字用例 L18-28 断言。代码中清空走 `handleClear`（Input.tsx:62-69）：`input.value = ""` 后手工构造 `{ target: input }` 事件调 onChange，这是受控模式下最脆弱的分支，却零覆盖。
- **建议**：fix 阶段补用例（1）受控 `value` + `onChange` 回设 `""` 时点击清空 → 输入框清空、回焦、`onChange` 收到 `target.value === ""`、清空按钮消失；（2）非受控清空断言 onChange 被调用。并在补测后修正交接单该行描述。

### P1（一致性 / a11y / 测试缺口）

**[P1] 1. field/Field.tsx:36-44（配合 26-31）— label 无程序化关联，控件缺少可访问名称来源**

- `label` 渲染为纯 `<span>`，既无 `htmlFor` 也无 `id`/`aria-labelledby` 挂到控件；error/hint 走 aria-describedby（仅描述），控件的 accessible name 只能靠消费者自行 `aria-label`。antd Form.Item 的 label 经 htmlFor + 控件 id 与输入关联。
- 现有 cloneElement 注入点已具备条件：Field 可自持 `useId` 生成 controlId，cloneElement 同时注入 `id={controlId}`，label 改 `<label htmlFor={controlId}>`（注意 label 需相应降级为非块级样式或加 block）。`id` 会被 Input/TextArea 的 `...rest`（Input.tsx:90 / TextArea.tsx:60）透传到真实原生控件，可行。
- **建议**：label 关联到控件；若维持 span 设计，至少在文档/类型注释中明确要求消费者自备 aria-label（现有交接单未提）。

**[P1] 2. field/Field.tsx:26-31 + select/Select.tsx — Field 对 Select 的 aria-describedby/id 注入被静默丢弃**

- SelectProps（Select.tsx:17-38）为显式 props 列表，无 `...rest` 透传，未知 props（含 aria-*、id）既不渲染也不报错（经 cloneElement 无类型检查注入）。Field + Select 组合下 error/hint 的 `aria-describedby` 关联失效，屏幕阅读器聚焦触发器时读不到校验消息。
- **建议**：SelectProps 增加 `id`/`aria-describedby`/`aria-invalid` 等透传到触发器 `<button>`（Select.tsx:84-89），或在 handoff 明确「Field 关联仅对原生元素与透传型组件生效」并为 Select 提供配套说明。可补一条 Field + Select 组合测试。

**[P1] 3. select/Select.tsx:144-170 — role=listbox/option 语义已声明，键盘操作缺失**

- 触发器具备 `aria-haspopup="listbox"`/`aria-expanded`、面板 `role="listbox"`、选项 `role="option"`+`aria-selected`，但选项不可聚焦：无 ↑/↓/Home/End/Enter/Space 选择、无 `aria-activedescendant`/焦点管理；打开后焦点留在触发器，Tab 移走面板不关闭。声明了 APG listbox 语义却不满足其键盘要求，纯键盘/读屏用户无法选中选项（仅能 Esc/外点关闭）。
- §2 v1 规格只列鼠标交互，若属有意范围收缩，需在 handoff 标注为 v2 候选；否则**建议**按轻量 APG 模式补：面板 `role="listbox"` + 每项 `tabIndex` roving（-1，选中/首项 0）或 `aria-activedescendant`，KeyDown 处理 ↑/↓/Home/End + Enter/Space 提交，并补键盘单测。

**[P1] 4. select/Select.tsx:84-143（尤其 102-127）— 清空控件非法嵌套于原生 button 内**

- `<button>`（L84）内嵌 `<span role="button" tabIndex={0}>`（L103-106）。HTML 规范禁止 button 内交互内容嵌套；AT 语义树可能出现 button 内再声明 button、Tab 顺序中多出同视觉区内的独立焦点项等不一致。handoff「关键决策 3」已自知并自评 P2。
- 行为上 stopPropagation/preventDefault 处理正确（L107-111、L71-76），但结构不合法。**建议**：将清空改为触发器外同层绝对定位按钮（保留 stopPropagation/键盘逻辑），或将触发器整体改为 `div[role="button"]`+aria-haspopup/aria-expanded 结构；至少补 Enter/Space 清空的键盘单测与 AT 验证。

**[P1] 5. input/TextArea.tsx:37,62-68 — showCount 在无 maxLength 时静默 no-op，与 antd 语义不一致**

- `showCounter = showCount && maxLength != null`：仅设 `showCount`（无 maxLength）时计数器完全不渲染，prop 静默失效；antd 的 showCount 无 maxLength 时仍显示纯字数计数，有 maxLength 才显示 `n/max`。
- **建议**：maxLength 为 null 时渲染 `{current.length}`；超限（受控值 > maxLength）时可后续加 danger 样式（P2）。若维持「仅配合 maxLength」，需在 plan/交接单标注该 antd 差异。

### P2（打磨建议）

**[P2] 1. input/Input.tsx:24-29+74 与 select/Select.tsx:31-37+91 — lg 档 px-[15px] 与基础 px-[10px] 同框输出，靠 Tailwind 输出顺序生效**

- 基础类含 `px-[10px]`，lg 档再追加 `px-[15px]`，两 utility 冲突。实测 Tailwind 4.3.3 对同属性任意值按数值升序输出（`.px-\[10px\]` 在 `.px-\[15px\]` 前），故当前 lg=15px 正确；但这是未文档化的排序依赖，升级/换序即可能视觉漂移。
- **建议**：把 padding 收进各尺寸档位完整串（基础类去掉 px-[10px]，sm/md 各自带 `px-[10px]`、lg 带 `px-[15px]`），保证任意时刻同一属性只有一个类。

**[P2] 2. input/Input.tsx:72-90 — 点击 wrapper（prefix/留白区）不聚焦 input**

- antd affix-wrapper 点击整行即聚焦；本实现聚焦环只在 input/清空按钮获得焦点时出现（focus-within）。**建议** wrapper 加 `onClick={() => inputRef.current?.focus()}`（前缀图标等交互节点需注意不阻断）。

**[P2] 3. input/Input.tsx:67 — handleClear 手工构造事件 + 双重断言**

- `onChange?.({ target: input } as unknown as ChangeEvent<HTMLInputElement>)` 产物缺 currentTarget/preventDefault 等字段，类型经 `as unknown as` 掩盖；消费者读 `currentTarget` 会得 null。**建议**改为真实事件派发（valueTracker + `dispatchEvent(new Event("input", { bubbles: true }))`），或至少在注释中说明事件对象形状，并借 P0-1 的受控清空用例固化行为。

**[P2] 4. input/Input.tsx:75-76 — error 状态聚焦后边框变为品牌绿**

- `focus-within:border-brand` 覆盖 `border-danger`：错误输入获得焦点后错误边框消失（改用绿 + 光环），视觉弱化错误语义；antd 错误态聚焦仍保持红。可接受，亦可 error 时聚焦保留 danger 语义（如 focus-within:border-danger 或 danger-soft 光环）。

**[P2] 5. input/TextArea.tsx:62-68 — resize="both" + showCount 时计数与右下缩放手柄可能重叠**

- 计数绝对定位于 bottom-right（`pr-[52px]` 只让文本避让），resize both 的缩放手柄同在右下角。默认 vertical 无问题；建议 both 时上移计数或文档提示。

**[P2] 6. Input/Select lg 对照 .search-box 的映射近似**

- 源 `.search-box` 底色 `#fbfcfa`、描边 `#bfcac3`（= line-strong）；本 lane 统一落 `bg-surface` + `border-line-input`。`#fbfcfa` 不在令牌集（handoff 决策 6 已如实记录），令牌约束下可接受；若想更贴近，底色可用 surface-muted(#f7f9f6)、描边用 border-line-strong。纯视觉建议。

**[P2] 7. field/Field.tsx:26-31 — cloneElement 覆盖子元素既有 aria-describedby**

- 消费者若已给控件自定义 aria-describedby，会被 Field 注入值整体替换。**建议**合并两值（已有 + 新生成），避免信息丢失。

**[P2] 8. 测试打磨（回应 P1）**

- Select 触发器/清空的键盘用例缺失（Enter/Space 开合、Enter/Space 清空且不误触发开关、Esc、方向键——若 P1-3 采纳则一并覆盖）；
- Field 无「Field + Input」「Field + Select」组合集成用例（P1-1/P1-2 的验证载体）；必填星号 aria-hidden、error role="alert" 等 a11y 属性无断言；
- TextArea 无 maxLength + showCount、受控超限计数两条路径无用例（呼应 P1-5）；
- Select 空 options 打开为无内容空面板，无「无数据」占位（antd 语义，可选，需决策）。

---

## 一致性核对（代码 vs 交接单，P0 之外）

- 文件清单、每文件用例数（8/6/10/5 = 29）、公共 API 清单、关键决策、验证证据数字与代码一致；目录边界未越界（未改 src/index.ts、index.css、theme/、hooks/、lib/、配置与其他 lane）。
- node 安全：四模块顶层无 window/document（Select 的 document 访问仅在 effect 内，Select.tsx:55-64）；hex/any 扫描干净。
- 测试真实性：断言多为真实 DOM/行为（value、class、onChange 参数、aria 属性），无空断言；唯一夸大处即 P0-1。

---

## 实现记录（fix 阶段）

实现方：form lane 反馈 worker（承接本 review）。文件边界：仅改 `src/components/input|select|field` 与 `refactor/reviews/form.md`。逐条回应：

### P0

**[P0] 1. Input.test.tsx 受控/非受控 allowClear 清空用例缺失 → 已实现**

- 动作：`Input.test.tsx` 新增受控清空用例（Harness 内 `value` + `onChange` 回设，点击清空后断言输入框值 `""`、回焦、`onChange` 收到 `target.value === ""`、`currentTarget` 为真实 input、清空按钮消失）；原非受控 defaultValue 清空用例补 `onChange` 断言（调用一次、`target.value === ""`）；输入后清空用例保留。
- 交接单（`refactor/handoffs/form.md`）该行描述修正未执行：handoffs 目录不在本 lane 文件边界内（plan §6 / 任务边界），但补测后「受控/非受控 + onChange 断言」描述已与实际代码一致，失实点消除。
- 证据：`src/components/input/Input.test.tsx`（新增 `clears a controlled value…`，改造两条 allowClear 用例）；`Input.tsx` 未改动清空路径之外逻辑。

### P1

**[P1] 1. Field label 无程序化关联 → 已实现**

- 动作：Field 自持 `useId`，生成 `controlId`；children 为元素且 `label` 存在时 `cloneElement` 注入 `id={controlId}`，label 渲染为 `<label htmlFor={controlId}>`（children 非元素时降级 `<span>`）。label 现为控件可访问名称来源；Input/TextArea 的 `...rest` 透传保证 id 落到原生控件，Select 经新增 `id` prop 落到触发器。
- 证据：`src/components/field/Field.tsx`；测试 `field/Field.test.tsx`「associates the label with the control id via htmlFor」「does not render a label element when the child is not an element」。

**[P1] 2. Field 对 Select 的 aria 注入被静默丢弃 → 已实现**

- 动作：`SelectProps` 增加显式 `id` / `aria-describedby` / `aria-invalid`，透传到触发器 `<button>`（不引入 `...rest` 避免未知属性静默吞掉）；补 Field + Select 组合测试（error 的 `aria-describedby` 落到触发器、label htmlFor 关联触发器 id）。
- 证据：`select/Select.tsx`；`field/Field.test.tsx`「propagates id/aria-describedby association into a Select trigger」。

**[P1] 3. Select 声明 listbox 语义但无键盘操作 → 已实现（aria-activedescendant 方案）**

- 动作：触发器 `onKeyDown` 实现轻量 APG listbox：关闭态 Enter/Space/↑/↓ 打开；打开态 ↑/↓/Home/End 移动高亮、Enter/Space 提交选中并关闭、Tab 关闭（Esc 由 useEscape 关闭）。触发器新增 `aria-controls`（指向面板 `id`）与 `aria-activedescendant`（指向高亮 option `id`），焦点保留在触发器；选项 `onMouseEnter` 同步高亮。新增键盘单测（Enter 打开 + ↓ + Enter 选中、Home/End/Space、Tab 关闭、aria-controls/activedescendant 引用真实 DOM）。
- 证据：`select/Select.tsx`；`select/Select.test.tsx` 新增 4 条用例。

**[P1] 4. 清空控件嵌套于原生 button → 已实现（结构修正）**

- 动作：清空从触发器内部迁出，改为同层绝对定位的**独立原生 `<button type="button" aria-label="清空">`**（`right-[11px] top-1/2`，位于箭头尾部槽位；触发器内原 chevron 位置在清空态由 `size-[22px]` 占位 span 替代，文本不会被覆盖）。点击不再冒泡到触发器（同层非嵌套），Enter/Space 走专用 `onKeyDown`（preventDefault + `commit("")`），清空后 `triggerRef.focus()` 归还焦点。新增 Enter/Space 清空键盘用例（断言不误开面板）。
- 证据：`select/Select.tsx`；`select/Select.test.tsx`「clears via keyboard Enter…」「clears via Space…」。

**[P1] 5. TextArea showCount 无 maxLength 时 no-op → 已实现**

- 动作：`showCount` 独立生效：有 `maxLength` 显示 `n/max`，无 `maxLength` 显示纯字数 `n`（antd 语义）；props 注释同步更新。补用例（无 maxLength 显示并随输入更新、受控超限计数 `10/5`）。
- 证据：`input/TextArea.tsx`；`input/TextArea.test.tsx` 新增 2 条用例。

### P2

**[P2] 1. px 同属性双类依赖 Tailwind 排序 → 已实现**

- 动作：Input 与 Select 的 padding 完整收进各尺寸档位（sm/md `px-[10px]`、lg `px-[15px]`），基础类去掉 `px-[10px]`，同属性任意时刻仅一个类。
- 证据：`input/Input.tsx`、`select/Select.tsx`。

**[P2] 2. 点击 wrapper 不聚焦 input → 已实现**

- 动作：Input 外层 span 增加 `onClick={() => inputRef.current?.focus()}`（antd affix-wrapper 语义）。
- 证据：`input/Input.tsx`。

**[P2] 3. handleClear 手工事件缺 currentTarget → 已实现**

- 动作：清空事件改为含 `target/currentTarget/preventDefault/stopPropagation/bubbles` 的完整形状，并统一经 `handleNativeChange` 分发（受控/非受控单一通路）；P0-1 新增用例固化（断言 `currentTarget` 为真实 input）。
- 证据：`input/Input.tsx`；`input/Input.test.tsx`。

**[P2] 4. error 聚焦后边框变品牌绿 → 已实现**

- 动作：错误态改为独占类组 `border-danger focus-within:border-danger`，非错误态 `border-line-input focus-within:border-brand`，消除 focus-within 覆盖 danger 的歧义与 CSS 排序依赖；`shadow-focus` 仍为品牌色光环（无 danger 阴影令牌，属可接受近似，原 review 亦标注可接受）。
- 证据：`input/Input.tsx`。

**[P2] 5. resize=both + showCount 计数与缩放手柄重叠 → 未采纳**

- 理由：纯视觉打磨项；计数绝对定位于右下角而 both 缩放手柄同角。修法（both 时上移计数或禁用展示）会改变计数位或需新增 resize 联动规则，视觉收益低且属 antd 也未做约束的边界组合；已在 TextArea 无文档承诺 both+showCount 布局，建议消费方避免该组合。保留 `pr-[52px]` 至少保证文本避让计数。

**[P2] 6. Input/Select 底色/描边贴近 .search-box → 未采纳**

- 理由：交接单决策 6 已如实记录令牌映射约束（`#fbfcfa` 不在令牌集，落 `bg-surface`+`border-line-input`）；改为 `surface-muted`/`line-strong` 属整体观感决策，会同时影响全部尺寸与状态的一致性，且与 review 自身「令牌约束下可接受」结论一致。若需贴近现有站点可留作后续设计统一处理。

**[P2] 7. Field 覆盖子元素既有 aria-describedby → 已实现**

- 动作：注入前合并子元素自带值与 Field 生成值（空格连接去空），不再整体替换。
- 证据：`field/Field.tsx`；`field/Field.test.tsx`「keeps an existing aria-describedby…」。

**[P2] 8. 测试打磨 → 大部分已实现**

- Select：键盘开合/选中（Enter、Space、↑/↓、Home/End）、Tab 关闭、清空 Enter/Space、aria-controls/activedescendant 引用均已补；Esc 已有用例。
- Field：「Field + Input」「Field + Select」组合、必填星号 `aria-hidden`、error `role="alert"`、label htmlFor 关联均已补断言。
- TextArea：maxLength+showCount（已有）、受控超限计数、无 maxLength 纯计数已补。
- Select 空 options「无数据」占位：**未实现**——antd 语义选项，review 标注「需决策」；当前空面板不崩溃（已有用例）。建议由主流程决定 v2 是否引入 empty slot 占位。

### 验证重跑

- `cd packages/ui && npx tsc --noEmit 2>&1 | grep -E "src/components/(input|select|field)"` → `no-own-tsc-errors`（全包 tsc exit 0）
- `cd packages/ui && npx vitest run src/components/input src/components/select src/components/field` → `Test Files 4 passed (4) / Tests 42 passed (42)`
- 全包 `npx vitest run` → `Test Files 20 passed (20) / Tests 229 passed (229)`（未使基线退化；本 lane 由 29 → 42 用例）
