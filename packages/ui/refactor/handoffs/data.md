# data lane 交接单（Card / List / Collapse / Descriptions）

- lane: `data`
- 实现者: worker subagent（本轮为超时中断后的续作：card 沿用第一轮产物，list 补测试，collapse/descriptions 本轮新实现）
- 日期: 2026-09-03
- 状态: **完成**（实现 + 单测 + tsc 全绿）

## 公共 API 清单

### Card（`src/components/card/`）

`Card`（`<section>` 容器，透传其余 HTML 属性）

| props                                          | 类型           | 默认    | 说明                                             |
| ---------------------------------------------- | -------------- | ------- | ------------------------------------------------ |
| `title`                                        | `ReactNode`    | —       | 标题，与 extra 同行 justify-between              |
| `extra`                                        | `ReactNode`    | —       | 右上角操作区                                     |
| `bordered`                                     | `boolean`      | `true`  | false 时无边框无阴影                             |
| `size`                                         | `"sm" \| "md"` | `"md"`  | 内边距 18px / 14px                               |
| `hoverable`                                    | `boolean`      | `false` | hover:border-brand（参照 .result-card.expanded） |
| `children` / `className` / `...HTMLAttributes` | —              | —       | 透传（`title` 属性被 Omit）                      |

导出类型：`CardProps`。

### List（`src/components/list/`）

`List<T>`（泛型，antd List 模型）

| props        | 类型                                    | 默认     | 说明                              |
| ------------ | --------------------------------------- | -------- | --------------------------------- |
| `dataSource` | `readonly T[]`                          | 必填     | 空数组渲染 empty 占位             |
| `renderItem` | `(item: T, index: number) => ReactNode` | 必填     | 行渲染                            |
| `separator`  | `boolean`                               | `false`  | divide-y divide-line-soft         |
| `empty`      | `ReactNode`                             | `「空」` | 空数据占位（居中 text-ink-muted） |
| `className`  | `string`                                | —        | 透传                              |

a11y：根 `role="list"`，项 `role="listitem"`。导出类型：`ListProps<T>`。

### Collapse（`src/components/collapse/`）

`Collapse`（antd Collapse 模型，受控/非受控）

| props               | 类型                       | 默认    | 说明                                    |
| ------------------- | -------------------------- | ------- | --------------------------------------- |
| `items`             | `readonly CollapseItem[]`  | 必填    | `{key, label, content, extra?}`         |
| `defaultActiveKey`  | `readonly string[]`        | `[]`    | 非受控初始展开项                        |
| `activeKey`         | `readonly string[]`        | —       | 受控展开项（传入后内部状态停用）        |
| `onActiveKeyChange` | `(keys: string[]) => void` | —       | 受控/非受控均触发，参数为「下一次」keys |
| `accordion`         | `boolean`                  | `false` | 仅允许一项展开                          |
| `className`         | `string`                   | —       | 透传                                    |

行为：面板 border-line-soft rounded-lg、间距 8px；头部 button（label 15px/600 text-ink + extra + chevron svg：收起 text-ink-faint，展开 rotate-180 + text-brand，transition-transform 200ms）；内容动画 `grid-rows-[0fr]→[1fr] transition-[grid-template-rows] duration-200`（与现有 .card-detail-wrap 同款），内层 `min-h-0 overflow-hidden` + 顶部 dashed line-soft 分隔；收起时内容 `aria-hidden` + `inert`（React 19 布尔属性）防焦点陷落。
a11y：button `aria-expanded`/`aria-controls`；内容 `role="region"` + `aria-labelledby`；焦点环 focus-visible outline-brand。
导出类型：`CollapseItem`、`CollapseProps`。

### Descriptions（`src/components/descriptions/`）

`Descriptions`（antd Descriptions 模型，dl/dt/dd 语义）

| props       | 类型                          | 默认   | 说明                                     |
| ----------- | ----------------------------- | ------ | ---------------------------------------- |
| `items`     | `readonly DescriptionsItem[]` | 必填   | `{label, value, icon?}`；空数组不渲染    |
| `column`    | `1 \| 2`                      | `1`    | 2 时 `sm:grid-cols-2`                    |
| `bordered`  | `boolean`                     | `true` | 行底 border-line-soft（参照 .info-list） |
| `className` | `string`                      | —      | 透传                                     |

行布局（与 .info-list 1:1）：`grid grid-cols-[24px_84px_minmax(0,1fr)] gap-[8px] items-center min-h-[44px]`；icon 槽 24px text-brand（aria-hidden，无 icon 时占位列保留）；dt 13px/700 text-ink-muted；dd 15px text-ink break-words。
导出类型：`DescriptionsItem`、`DescriptionsProps`。

## 文件清单（本 lane 允许范围内）

```
src/components/card/Card.tsx            # 组件实现（第一轮产物，本轮复核符合 plan §2）
src/components/card/Card.test.tsx       # 9 用例（第一轮产物，本轮补 cleanup + 修 1 处断言）
src/components/card/index.ts            # barrel
src/components/list/List.tsx            # 组件实现（第一轮产物，本轮复核符合 plan §2）
src/components/list/List.test.tsx       # 8 用例（本轮新增）
src/components/list/index.ts            # barrel（本轮重写）
src/components/collapse/Collapse.tsx    # 组件实现（本轮新增）
src/components/collapse/Collapse.test.tsx # 15 用例（本轮新增）
src/components/collapse/index.ts        # barrel（本轮重写）
src/components/descriptions/Descriptions.tsx    # 组件实现（本轮新增）
src/components/descriptions/Descriptions.test.tsx # 8 用例（本轮新增）
src/components/descriptions/index.ts    # barrel（本轮重写）
refactor/handoffs/data.md               # 本交接单
```

未触碰：`src/index.ts`（总 barrel 已预占位 export 四个目录）、`src/index.css`、`src/theme/`、`src/hooks/`、`src/lib/`、package.json、其他 lane 目录。

## 关键决策

1. **Card 语义标签**：用 `<section>` 容器 + `<header>` 头行；`title` 与 HTML `title` 属性冲突，故 `Omit<HTMLAttributes<HTMLElement>, "title">`。
2. **List 行 key 用 index**（与 antd 无 key 数据源行为一致）；空态根节点不带 role="list"（无列表语义），仅占位 div。
3. **Collapse 受控语义**：点击在受控模式下**只回调不 setState**（antd 同款），UI 跟随 `activeKey` 更新；`onActiveKeyChange` 参数为变化后的完整 keys 数组。
4. **Collapse 收起内容保留在 DOM**（为 0fr→1fr 动画），叠加 `aria-hidden` + `inert`（React 19 原生布尔属性）排除键盘/读屏访问；展开时两属性均移除（`aria-hidden` 用 `undefined` 避免渲染 `"false"`）。
5. **Descriptions 用 dl/dt/dd** 语义（screen reader 可识别 term/definition）；icon 槽恒定 24px 保留列对齐。
6. **测试显式 `afterEach(cleanup)`**：vitest 未开 `globals: true`，RTL 自动 cleanup 不生效，跨用例 DOM 累积导致 "Found multiple elements"。在本 lane 各测试文件内手动注册，**未改共享的 vitest.setup.ts/vitest.config.ts**（超出文件边界）——建议主流程在 Phase 3 于 vitest.setup.ts 统一加 `afterEach(cleanup)` 或开 globals，移除各文件的手工 cleanup。
7. 样式全部使用 @theme 令牌工具类 + 任意值尺寸（`p-[10px_14px]`、`grid-cols-[24px_84px_minmax(0,1fr)]` 等，均为尺寸/布局值，非色值）；无硬编码 hex/rgba；动效 200ms ≤ 300ms，reduced-motion 由 index.css 全局兜底。
8. node 安全：组件源码零 window/document 访问（测试文件内的 `document.querySelector` 仅限 jsdom 测试环境，且被 tsconfig.build 排除出产物）。

## 验证证据

```
$ cd packages/ui && npx tsc --noEmit 2>&1 | grep -E "src/components/(card|list|collapse|descriptions)" || echo no-own-tsc-errors
no-own-tsc-errors
（全仓 tsc 仅余 form lane 的 input/field 报错，属并行 lane 范畴，已按要求忽略）

$ cd packages/ui && npx vitest run src/components/card src/components/list src/components/collapse src/components/descriptions
 Test Files  4 passed (4)
      Tests  40 passed (40)

$ grep -rnE "#[0-9a-fA-F]{3,8}\b|rgba?\(" src/components/{card,list,collapse,descriptions}
（无输出：无硬编码色值）
```

## 未完成项

- 无。
