# data lane review（Card / List / Collapse / Descriptions）

- lane: `data`
- 审查者: 独立 reviewer（全新独立上下文，未参与本 lane 实现；以代码为准，不信任交接单）
- 审查依据: `refactor/plan.md` §2（组件规格）/ §5（令牌）/ §7（编码规范）/ §8（review 格式）；`refactor/handoffs/data.md`
- 审查对象: `src/components/card|list|collapse|descriptions` 全部实现与测试文件（只读）

## 取证命令与结果

```
$ npx tsc --noEmit ; echo "tsc-exit=$?"
tsc-exit=0        # 全仓 0 错误（本 lane grep 亦为 no-own-tsc-errors）
$ npx vitest run src/components/card src/components/list src/components/collapse src/components/descriptions
 Test Files  4 passed (4)
      Tests  40 passed (40)
$ grep -rnE "#[0-9a-fA-F]{3,8}\b|rgba?\(" src/components/{card,list,collapse,descriptions}
（无输出：无硬编码色值）
$ grep -nE "\bany\b" src/components/{card,list,collapse,descriptions}
（无输出：无 any）
$ grep -nE "window\.|document\." src/components/{card,list,collapse,descriptions}/*.tsx
（实现文件无输出；window/document 仅出现于 .test.tsx 的 jsdom 测试内，被 tsconfig.build 排除）
$ git status --porcelain
?? packages/      # 整包未纳入 git 跟踪，无法用 git diff 证明文件边界；已用目录清单人工核对（见下）
```

实际用例数（`grep -c '^\s*it('`）：card 9 / list 8 / collapse 15 / descriptions 8 = 40，与 vitest 结果一致。

### 交接单核对结论

- 公共 API 清单、默认值、行为描述（Card section+header、List role=list/listitem、Collapse 受控/非受控 + `aria-hidden`/`inert`、Descriptions dl/dt/dd + 24/84 列）与代码逐条一致。
- 决策 1/3/4/5/7/8 与代码一致；决策 6（`afterEach(cleanup)`）与各测试文件一致，且 vitest 未开 `globals`，RTL 自动 cleanup 确不生效，推断成立。
- 唯一失实处：Collapse 声称「14 用例」，实际 15（总数 40 与验证一致），见 P2-4。
- 文件清单与实际目录一致（每组件仅 `.tsx` + `.test.tsx` + `index.ts`）；`src/index.ts` 四目录预占位 export 未重复改动。

## 审查意见

### P0

无 P0（无功能/类型/规范硬伤；交接单无实质性失实）。

### P1

- [P1] 1. `src/components/collapse/Collapse.tsx:80-83` — `item.extra` 渲染在可点击的 `<button>`（toggle 头部）内部。若消费者传入交互型 extra（如复制按钮/链接），会产生 button 嵌套 button 的非法 HTML、点击 extra 冒泡误触折叠，键盘/读屏语义混乱（当前测试仅用 span 作 extra，未暴露）。antd 的 extra 位于 header 容器但 header 不是 button。建议：头部改为 flex 行结构，仅 label+chevron 作为 button，extra 作为 button 外的兄弟节点；或至少在文档中约束 extra 只能为非交互内容。
- [P1] 2. `src/components/collapse/Collapse.tsx:24,38,56` — 回调命名 `onActiveKeyChange` 与 antd Collapse 的 `onChange` 不一致，也与本库其他受控组件约定不一致（`src/components/tabs/Tabs.tsx` 用 `activeKey`/`onChange`/`defaultActiveKey`，antd 模型）。行为（受控只回调不改内部状态、参数为下一次完整 keys）正确，但命名增加 antd 迁移/学习成本。建议对外 API 改为 `onChange?: (keys: string[]) => void`（语义已一致，仅更名），或与主流程确认后统一为库内命名约定。

### P2

- [P2] 3. `src/components/descriptions/Descriptions.tsx:40-51` — `<dl>` 的每个 `<div>` 组内除 dt/dd 外还含装饰性 `<span aria-hidden>`。HTML content model 要求 dl 内的 div 只能包裹 dt/dd 组，混入 span 不合规（aria-hidden 使读屏不受影响，但 HTML 校验不过、语义稍脏）。建议：将 icon 并入 `<dt>`（调整网格让 dt 跨前两列，保持 24px/84px 视觉列），或改用不违反 content model 的结构。
- [P2] 4. `refactor/handoffs/data.md`（Collapse 行）— 声称 Collapse「14 用例」，实际 `Collapse.test.tsx` 为 15 用例；文件级总数与验证结果（40）一致、无实质影响，但交接单计数不精确。建议修正为 15。
- [P2] 5. `src/components/card/Card.tsx:36-56` — 根元素用 `<section>` 且无 title 时无任何可访问名称；重复使用会产生无名称 section / 嵌套 section 语义噪音（antd 用 div，无此问题）。建议：无 title 场景改用 `div`，或 title 存在时在 `<header>` 内使用真正的标题元素（h2/h3…）并 `aria-labelledby` 关联。
- [P2] 6. `src/components/list/List.tsx:45-47` — 行 key 恒为 `index`，数据源插入/重排/过滤时无稳定身份，React 可能错配 DOM 与行内状态。静态列表场景可接受（交接单已注明参照 antd 无 key 行为），建议支持可选 `rowKey`（如 antd `rowKey`）或文档化该限制。
- [P2] 7. `src/components/collapse/Collapse.tsx:90` + `Collapse.test.tsx` — 收起态叠加 `inert` 的实现正确且 React 19 支持布尔渲染，但测试只在展开后断言「不再 inert」，未直接断言收起态存在 `inert` 属性。建议补一条收起态 `expect(content).toHaveAttribute("inert")`，使 inert 行为被真实锁定。

## 总体结论

- 审查通过（无 P0、无阻塞问题）：API 与 antd/§2 规格一致（受控/非受控、回调语义正确）；TS strict 完整（props 全显式、无 any、无未用变量）；组件文件零硬编码色值，圆角/描边/文本色/阴影全部落在 §5 令牌类；动效 200ms ≤ 300ms 且由 index.css 全局 reduced-motion 兜底；实现文件模块顶层零 window/document；测试为真实渲染/交互/a11y 断言且 40 例全过，覆盖渲染、交互、a11y、空态、受控、长文本、空数组等边缘态；文件边界符合（仅本 lane 目录 + 交接单）。
- **结论：可进入 fix 阶段。** 建议处理 P1（1、2），P2 酌情（3–7 均为打磨项）。
- 残余风险：整包尚为未跟踪目录（`?? packages/`），无法用 git 基线证明「未越界改动」，本 reviewer 以目录清单 + index.ts/主题/配置内容比对替代；建议主流程 Phase 3 建立提交基线后复核。

## 实现记录（fix 阶段由实现方追加）

> 承接方：data lane 反馈实现（worker）；日期：2026-09-03。逐条回应如下。文件边界：仅修改 `src/components/card|list|collapse|descriptions` 目录文件与本文档；`refactor/handoffs/*` 不在边界内，无法修改。

### P0

无 P0（与 review 一致，无需处理）。

### P1

- **[P1] 1 → 已实现**。`Collapse.tsx` 头部重构为 flex 行：toggle `<button>`（flex-1）只包含 label + chevron，`item.extra` 作为按钮外的右侧兄弟节点渲染。交互型 extra 不再造成 button 嵌套/冒泡误触折叠。`CollapseItem.extra` 注释同步更新为「位于 toggle 按钮之外的头部右侧；可为交互型内容」。证据：`src/components/collapse/Collapse.tsx`；测试新增「extra 位于 toggle 按钮之外」与「交互型 extra：点击不触发折叠（无 button 嵌套）」两条，见 `src/components/collapse/Collapse.test.tsx`。
- **[P1] 2 → 已实现**。对外回调由 `onActiveKeyChange` 更名为 `onChange?: (keys: string[]) => void`（与 antd Collapse `onChange` 及本库 Tabs 的受控约定一致）；受控/非受控行为、参数语义（下一次 keys）不变。库内无其他调用点（grep 确认仅本组件与测试引用）。证据：`src/components/collapse/Collapse.tsx` + `Collapse.test.tsx`（两处受控测试与两处描述同步更新）。

### P2

- **[P2] 3 → 已实现**。Descriptions 行内不再把装饰 `<span>` 与 dt/dd 并列为 `dl > div` 的子级（违反 dl content model）：icon 并入 `<dt>`，`dt` 用 `col-span-2` 跨前两列并提供内网格 `grid-cols-[24px_84px]`（+ `gap-[8px]`），保持 24px/84px 视觉列与占位槽；`dl > div` 下仅剩 dt/dd 组，HTML 合规。证据：`src/components/descriptions/Descriptions.tsx` + 测试更新（dt/dd 对、行布局、icon 槽用例），见 `Descriptions.test.tsx`。
- **[P2] 4 → 未采纳（理由：文件边界）**。该意见指向 `refactor/handoffs/data.md` 的 Collapse 用例数（14 vs 实际 15）。任务文件边界只允许修改本 lane `src/components/…` 与 `refactor/reviews/data.md`，`handoffs/*` 属主流程文件，不在此范围内；数值偏差无功能影响（总数与 review 取证一致）。
- **[P2] 5 → 已实现**。Card 根元素：`title` 存在时渲染 `<section>` 且 `aria-labelledby` 关联标题元素（`useId` 生成，标题 `<div>` 持有该 id，保证 section 具备可访问名称）；`title` 为 null 时改用 `<div>`，消除无名称 section / 嵌套 section 噪音。`header` 与内容布局不变。证据：`src/components/card/Card.tsx` + 新增根语义测试（section+aria-labelledby / div 分支），见 `Card.test.tsx`。
- **[P2] 6 → 已实现（函数签名形式）**。List 新增 `rowKey?: (item: T, index: number) => string | number`（antd List rowKey 的函数签名），提供则用作行 key，缺省回退 index。仅实现函数签名（不实现字符串字段名形式）以保持 `List<T>` 泛型不加 `T extends object` 约束；静态列表场景仍可忽略。证据：`src/components/list/List.tsx` + 新增稳定身份测试（重排后行 DOM 随数据复用而非重建），见 `List.test.tsx`。
- **[P2] 7 → 已实现**。收起态断言补齐：`Collapse.test.tsx`「默认全部收起」用例新增 `expect(content).toHaveAttribute("inert")`，inert 行为被真实锁定（展开后不再 inert 的既有断言保留）。证据：`src/components/collapse/Collapse.test.tsx`。

### 重跑验证结果

```
$ npx tsc --noEmit ; echo "tsc-exit=$?"
（全仓 0 错误；本 lane grep 输出 no-own-tsc-errors）
$ npx vitest run src/components/card src/components/list src/components/collapse src/components/descriptions
 Test Files  4 passed (4)
      Tests  43 passed (43)   # 基线 40 + 新增 3（card +1 / collapse +1 / list +1）
$ npx vitest run   # 全包
 Test Files  20 passed (20)
      Tests  208 passed (208)
```

无改动文件越界（仅上述 4 个组件目录 + 本文档）。
