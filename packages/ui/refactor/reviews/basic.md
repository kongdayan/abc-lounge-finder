# basic lane 独立 review（Button / Tag / Badge）

- lane：`basic`
- 审查者：独立 reviewer（全新上下文 sub-agent，不信任交接单，以代码为准）
- 审查对象：`src/components/button`、`src/components/tag`、`src/components/badge`（实现 + 测试 + barrel，只读）
- 交接单核对：`refactor/handoffs/basic.md` 与代码**逐条一致**。API（类型/默认值/data-* 钩子）、行为（loading→spinner+disabled+aria-busy、closable→stopPropagation 后 onClose、Badge 显示优先级与不可见时不产生包裹层）、样式类、文件清单、关键决策、测试用例数（13+8+10=31）均与实现吻合；无失实、无夸大。

## 取证命令与结果

```
$ cd packages/ui && npx tsc --noEmit 2>&1 | grep -E "src/components/(button|tag|badge)" || echo no-own-tsc-errors
no-own-tsc-errors

$ cd packages/ui && npx vitest run src/components/button src/components/tag src/components/badge
 Test Files  3 passed (3)
      Tests  31 passed (31)
```

辅助静态检查（本 reviewer 自跑）：

```
$ grep -nE "#[0-9a-fA-F]{3,8}|rgba?\(" src/components/{button,tag,badge}/*.tsx   → none（组件内无硬编码色值）
$ grep -nE "window|document" src/components/{button,tag,badge}/*.tsx            → none（模块顶层无 DOM 访问）
$ grep -nE "\bany\b" src/components/{button,tag,badge}/*.tsx                    → none（TS strict 类型完整）
```

跨文件引用核对：三个目录仅被 `src/index.ts` 的总 barrel 预占位 `export *`（第 6–8 行），basic lane 未触碰 `src/index.ts` / `src/index.css` / `src/theme/` / `src/hooks/` / `src/lib/` / 配置文件 / 其他 lane 目录。文件边界干净。

## 审查意见

### P0

无 P0。

### P1

`[P1] 1. 测试缺口（a11y 断言）— Tag.test.tsx / Button.test.tsx / Badge.test.tsx`
Tag 关闭按钮被实现为真实 `<button>`（键盘可达，严格优于 antd v5），但测试仅用 `fireEvent.click` 验证，未验证键盘激活路径（Enter/Space 触发 `onClose`）——组件升级出的键盘可达性没有对应的真实行为断言。此外：装饰性图标 `aria-hidden`（Button 的 loading spinner svg `Button.tsx:53`、Tag 关闭 × svg `Tag.tsx:55`）、`focus-visible` 焦点环类、以及「非 loading 时 Button 不渲染 `aria-busy`」均无断言。
修改建议：补 `fireEvent.keyDown(closeBtn, { key: "Enter" })` / `{ key: " " }` 断言 `onClose` 触发；断言 spinner/× svg 带 `aria-hidden`、Button 默认无 `aria-busy` 属性；对可聚焦控件断言焦点环类存在。

`[P1] 2. 测试缺口（§7 边缘态「超长文本」）— 三个测试文件`
plan §7 测试要求「空、禁用、超长文本」，空与禁用已覆盖，但三组件均无超长文本用例。Tag 是 `whitespace-nowrap` 单行 pill（`Tag.tsx` baseClasses），长内容不换行，存在容器内溢出/截断风险；Badge 未覆盖超大 count（如 1e6 → "99+"）与超长 children 叠加；Button 无长 label 冒烟。
修改建议：补渲染冒烟断言（不 crash、控件可检索、可访问名完整），Tag 侧可顺带确认长文本下关闭按钮不被挤出或记录已知截断行为。

### P2

`[P2] 3. Tag.tsx:47 — 关闭按钮 aria-label 硬编码英文 "Close"`，不可覆写，与中文产品语境不一致（标签内容为消费方中文）。建议增加 `closeLabel?: string`（默认 "Close"）或后续接入 ConfigProvider 的 locale 机制。另外 16px（`size-4`）可点区小于 WCAG 2.5.8 的 24px 目标尺寸下限，可考虑扩大内区或借助 padding 提升触达面积（antd 同尺寸，属可选改进）。

`[P2] 4. Badge.tsx — 缺少 antd 的 `title`/计数可访问上下文`。children 叠加模式下，屏幕阅读顺序为「子内容 3」，数字与内容无语义关联；`dot` 为纯 `aria-hidden` 装饰（`Badge.tsx:44`），AT 用户完全感知不到状态。建议补 `title?: string` prop（挂到计数元素，antd 同款），并在文档注明 dot 场景需消费方在包装元素补 `aria-label`。

`[P2] 5. Button.tsx:89 — `block`仅加`w-full`，内容不居中`。`inline-flex` 默认 `justify-content: flex-start`，全宽按钮的标签贴左（padding 起），与 antd block 按钮内容居中语义不一致。建议 `block && "w-full justify-center"`（或在基础类补 `justify-center`，auto 宽度时无视觉副作用）。

`[P2] 6. Button.tsx:47-48 — loading 与 disabled 视觉无法区分`（交接单提示 1 属实）。建议 loading 时叠加 `cursor-progress`（或引入 `aria-busy` 分支的轻微视觉差异），供用户区分「处理中」与「已禁用」。

`[P2] 7. Button.tsx:83 — 推导的 `aria-busy` 可被透传覆盖`。`aria-busy={loading || undefined}` 写在 `{...rest}` 之前，`ButtonHTMLAttributes` 合法的显式 `aria-busy` 经 rest 展开会覆盖推导值，loading 时可能被误置为 "false"。建议解构 `aria-busy` 并与 `loading` 合并（loading 为 true 时强制 true）。

`[P2] 8. 测试与 Tailwind 类名耦合较紧`。多数断言依赖实现类名清单（如 `px-2.5`/`text-[13px]`/`bg-surface`），样式微调即碎；好在同时断言了 `data-type`/`data-size`/`data-color` 稳定钩子。建议后续以 data-* 与行为断言为主、视觉类名断言为辅（非阻塞，记录取向）。

## 总体结论

- P0 = 0，P1 = 2（均为测试覆盖缺口，非功能/类型/规范硬伤），P2 = 6（打磨项）。
- 交接单与代码一致，无失实；文件边界干净；类型 strict、无硬编码色值、无模块顶层 DOM 访问；取证命令全绿。
- **无阻塞问题**，本 lane **可进入 fix 阶段**：实现方应优先补齐 P1 的键盘可达性测试与「超长文本」边缘用例，P2 酌情处理（其中 3/4/5 项贴近 antd API 一致性，建议采纳）。

## 实现记录（fix 阶段）

> 承接上述 review 意见。P0=0；P1 两条全部实现；P2 采纳 3/4/5/6/7，8 记录取向，3 中「24px 点区」部分未采纳（理由见下）。

| 意见                                     | 处理                   | 动作摘要                                                                                                                                                                                                                                                                                                                                                                                                                                                                | 证据（文件）                                                               |
| ---------------------------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| [P1] 1. 测试缺口（a11y 断言）            | 实现（有环境适配说明） | Tag 关闭按钮补「原生 `<button type="button">` 可聚焦 + 焦点环类 + 聚焦后激活 click 到达 onClose」断言；`×` svg、Button loading spinner svg 补 `aria-hidden="true"` 断言；Button 补「非 loading 不渲染 aria-busy」、焦点环类断言。键盘路径环境说明：jsdom 对不可信事件不实现「键盘→click」浏览器默认动作（需 `@testing-library/user-event`，本包未安装且禁止 npm install），故以「聚焦 + 激活 click」等价验证行为语义，原生 button 语义保证 Enter/Space 可达性由平台提供 | `src/components/tag/Tag.test.tsx`、`src/components/button/Button.test.tsx` |
| [P1] 2. 测试缺口（超长文本）             | 实现                   | Tag 补超长内容 + closable 冒烟（不 crash、文本可检索、关闭按钮仍在 DOM）；Badge 补超大 count（1e6→"99+"、自定义 overflowCount→"999+"）与超长 children 叠加冒烟；Button 补超长 label 冒烟（可检索、可访问名完整）                                                                                                                                                                                                                                                        | 三个 `.test.tsx`                                                           |
| [P2] 3. Tag closeLabel / 点区            | 部分实现               | 采纳：新增 `closeLabel?: string`（默认 "Close"），关闭按钮 `aria-label={closeLabel}`，中文消费方可传「关闭」。未采纳：24px 可点区下限 —— Tag 为单行小 pill（antd v5 同尺寸、同字号，close 图标 16px），扩大内区会撑高 pill、偏离 `.badge` 视觉；后续接入 ConfigProvider locale 时一并处理                                                                                                                                                                               | `src/components/tag/Tag.tsx`、`Tag.test.tsx`                               |
| [P2] 4. Badge title / 计数可访问上下文   | 实现                   | 新增 `title?: string`，透传到计数 pill 与 dot 徽标元素（antd 同款）；组件 docblock 注明 dot 纯装饰不可感知、消费方应在包裹元素补 aria-label/role；补 title 透传测试与 dot 装饰性断言                                                                                                                                                                                                                                                                                    | `src/components/badge/Badge.tsx`、`Badge.test.tsx`                         |
| [P2] 5. Button block 内容不居中          | 实现                   | 基础类补 `justify-center`：非块级按钮内容本就随内容收缩无视觉差异，块级（w-full）与 flex 拉伸场景下内容居中，与 antd 语义一致                                                                                                                                                                                                                                                                                                                                           | `src/components/button/Button.tsx`、`Button.test.tsx`                      |
| [P2] 6. loading 与 disabled 视觉无法区分 | 实现                   | 提取互斥 `stateClasses`：loading → `cursor-progress` 且不淡化（完整颜色，同 antd）；disabled（非 loading）→ `cursor-not-allowed` + `disabled:opacity-45`；其余 → `cursor-pointer`。三类互斥避免依赖变体与工具类级联顺序                                                                                                                                                                                                                                                 | `src/components/button/Button.tsx`、`Button.test.tsx`                      |
| [P2] 7. 推导 aria-busy 可被 rest 覆盖    | 实现                   | 从 props 显式解构 `aria-busy`（不再落入 `...rest`），渲染为 `loading                                                                                                                                                                                                                                                                                                                                                                                                    |                                                                            | ariaBusy |     | undefined`：loading 时强制 "true"，非 loading 保留消费方值；补双向断言 | `src/components/button/Button.tsx`、`Button.test.tsx` |
| [P2] 8. 测试与 Tailwind 类名耦合         | 未采纳（记录取向）     | 属方法论意见、非缺陷。维持现状：本 lane 断言以 data-* 钩子与行为为主，视觉类名断言仅用于语义/状态类（如 cursor/opacity/焦点环）；本次新增断言同样优先行为与钩子。不引入额外抽象                                                                                                                                                                                                                                                                                         | —                                                                          |

### fix 后重跑验证

```
$ cd packages/ui && npx tsc --noEmit 2>&1 | grep -E "src/components/(button|tag|badge)" || echo no-own-tsc-errors
no-own-tsc-errors

$ cd packages/ui && npx vitest run src/components/button src/components/tag src/components/badge
 Test Files  3 passed (3)
      Tests  44 passed (44)   # 基线 31 → 44（新增 13）
```

备注：当前工作树下全包 vitest/tsc 存在 1 处与本次 lane 无关的既有失败（`src/components/collapse/Collapse.test.tsx:151`，data lane，`defaultActiveKey={["x"]}` 超出其 `"a"|"b"|"c"` 字面量键类型；该文件未 import 本 lane 任何模块）。本 lane 文件边界内取证命令全绿。
