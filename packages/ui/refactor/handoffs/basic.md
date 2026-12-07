# basic lane 交接单（Button / Tag / Badge）

> lane: `basic` · 阶段：实现（第 1 段） · 状态：**已完成，本 lane 全绿**

## 公共 API 清单

### Button（`src/components/button`）

对标 antd Button，视觉参照现有 `.chip-button` / `.chip-button.primary` / `.retry-button` / `.icon-button`。

```ts
export type ButtonType = "primary" | "default" | "text";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> {
  type?: ButtonType; // 视觉类型，默认 "default"
  htmlType?: "button" | "submit" | "reset"; // 原生 button type，默认 "button"
  size?: ButtonSize; // 默认 "md"
  icon?: ReactNode; // loading 时被 spinner 替代
  loading?: boolean; // 显示内联 spinner + 禁用 + aria-busy
  block?: boolean; // 全宽（w-full）
  // + 透传全部原生 button 属性（onClick / aria-* / title …）
}
export function Button(props: ButtonProps): ReactElement;
```

行为要点：

- `type` 冲突处理：`Omit<…, "type">` + `htmlType`（antd 同款 API）；默认渲染 `type="button"` 防表单误提交；
- `disabled || loading` 时原生 `disabled`，onClick 不触发；loading 另置 `aria-busy="true"`；
- 视觉：primary=实心 `bg-brand text-surface`（hover `brand-deep`）；default=白底 `border-line-chip`（hover 品牌绿描边/文字）；text=无边框 `text-brand`（hover `surface-hover`）；
- 尺寸：sm=`px-2.5 py-1.5 text-[13px]` / md=`px-3.5 py-2 text-sm` / lg=`px-4 py-2.5 text-[15px]`，gap-1.5(6px)、rounded-lg、600 字重（同 .chip-button）；
- 附加钩子：`data-type` / `data-size` 属性（测试断言 + 外部 CSS 覆写用）；
- disabled `opacity-45 cursor-not-allowed`（同现有 :disabled 规则）；焦点环统一 `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand`；
- 样式全部 @theme 令牌工具类，无硬编码色值；模块顶层无 window/document 访问。

### Tag（`src/components/tag`）

```ts
export type TagColor = "default" | "brand" | "danger";

export interface TagProps {
  color?: TagColor; // 默认 "default"
  closable?: boolean; // 默认 false
  onClose?: (event: MouseEvent<HTMLButtonElement>) => void; // 点击已 stopPropagation
  children?: ReactNode;
  className?: string;
  title?: string;
}
export function Tag(props: TagProps): ReactElement;
```

行为要点：

- pill `rounded-full`、13px 700、`whitespace-nowrap`、px-2.5 py-1（介于 .badge 与 .release-tag 之间，antd 单一尺寸语义）；
- 颜色：default=`bg-surface border-line text-ink-secondary`（.badge 参照）；brand=`bg-brand-soft border-brand-line text-brand-deep`（.release-tag 参照）；danger=`bg-danger-soft border-danger text-danger`；
- 关闭按钮：16px 圆形 `aria-label="Close"`、内联 × svg `aria-hidden`、点击 `stopPropagation` 后调 `onClose`、hover `bg-ink/10`；
- `data-color` 属性供测试/覆写。

### Badge（`src/components/badge`）

```ts
export interface BadgeProps {
  count?: number; // 数字徽标；0 时默认隐藏（showZero 除外）
  showZero?: boolean;
  overflowCount?: number; // 默认 99，超出显示 "N+"
  dot?: boolean; // 8px 圆点，忽略 count
  children?: ReactNode; // 有则绝对定位叠加右上角；无则独立小 pill
  className?: string;
}
export function Badge(props: BadgeProps): ReactElement;
```

行为要点：

- 独立 pill 样式 1:1 参照 `.filter-badge`：`h-[18px] min-w-[18px] px-[5px] rounded-full bg-brand text-surface text-[11px] font-bold`；
- 显示逻辑（antd 语义）：`dot` > `count>0` > `count=0 && showZero`；均不满足时——有 children 则**直接透传 children（无包裹层）**，无 children 则渲染 `null`；
- children 模式：`relative inline-flex` 包裹 + `absolute -right-1 -top-1` 叠加；
- dot 为 `aria-hidden` 装饰（8px `size-2 rounded-full bg-brand`）。

## 文件清单（本 lane 全部改动）

| 文件                                    | 说明                                                                                                                                  |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/button/Button.tsx`      | Button 实现                                                                                                                           |
| `src/components/button/Button.test.tsx` | 13 个用例（渲染/三种 type/三种 size/点击/禁用/loading spinner/aria-busy/icon 替换/block/className 与原生属性透传/htmlType/icon-only） |
| `src/components/button/index.ts`        | barrel：`Button` + `ButtonProps` / `ButtonType` / `ButtonSize`                                                                        |
| `src/components/tag/Tag.tsx`            | Tag 实现                                                                                                                              |
| `src/components/tag/Tag.test.tsx`       | 8 个用例（默认/brand/danger 样式、无关闭按钮、closable+onClose、stopPropagation、空 children、title 透传+className）                  |
| `src/components/tag/index.ts`           | barrel：`Tag` + `TagProps` / `TagColor`                                                                                               |
| `src/components/badge/Badge.tsx`        | Badge 实现                                                                                                                            |
| `src/components/badge/Badge.test.tsx`   | 10 个用例（独立 pill/0 隐藏/showZero/99+ 封顶/边界=99/自定义 overflow/dot 忽略 count/children 叠加/不可见时无包裹层/全空渲染 null）   |
| `src/components/badge/index.ts`         | barrel：`Badge` + `BadgeProps`                                                                                                        |
| `refactor/handoffs/basic.md`            | 本交接单                                                                                                                              |

未触碰：`src/index.ts`（总 barrel 已预占位 `export * from` 三目录，无需改动）、`src/index.css`、`src/theme/`、`src/hooks/`、`src/lib/`、`package.json`、配置文件、其他 lane 目录。

## 关键决策

1. **`Omit<…, "type">` + `htmlType`**：原生 `button[type]` 与 antd 视觉 `type` 冲突，antd 同款解法；默认 `htmlType="button"` 防止库内按钮在表单中误提交。
2. **测试文件显式 `afterEach(cleanup)`**：包级 `vitest.config.ts` 未开 `globals: true`（配置文件归主流程管，lane 不改），RTL 自动清理不注册，不显式 cleanup 会跨用例 DOM 残留导致 `getByRole` 多命中（首轮 11 个用例因此失败，修复后全绿）。与 overlay lane 决策一致。
3. **hover 态用 `enabled:hover:`**（Button）：禁用/loading 时不产生 hover 变体。
4. **Tag 单一尺寸**（px-2.5 py-1）：.badge 与 .release-tag 高度差异按 antd Tag 语义统一；如需 .badge 大尺寸可由消费方 `className` 覆写。
5. **Badge 不可见时不产生包裹层**：避免破坏消费方布局（.filter-badge 原站点的 visibility 常驻技巧不适用于 antd 徽标语义，弃用）。
6. **`data-type`/`data-size`/`data-color` 属性**：作为稳定 CSS 钩子与测试断言点，不引入运行时 className 字符串匹配。
7. **loading spinner 为内联 svg**（`animate-spin`、`strokeWidth 2.5`、`aria-hidden`），尺寸随 size 档位（14/16/18px）。

## 验证证据（本 lane）

```
$ cd packages/ui && npx tsc --noEmit 2>&1 | grep -E "src/components/(button|tag|badge)" || echo no-own-tsc-errors
no-own-tsc-errors

$ cd packages/ui && npx tsc --noEmit; echo exit=$?
exit=0   # 全包 typecheck 亦无错误（其他 lane 已完成或占位安全）

$ cd packages/ui && npx vitest run src/components/button src/components/tag src/components/badge
 Test Files  3 passed (3)
      Tests  31 passed (31)

$ grep -E "#[0-9a-fA-F]{3,8}|rgba?\(" src/components/{button,tag,badge}/*.tsx → 无硬编码色值
$ grep -E "window|document" src/components/{button,tag,badge}/{Button,Tag,Badge}.tsx → 无 window/document
```

## 未完成项 / 给 review 的提示

- 无未完成项。
- 提示 1：Button `loading` 与 `disabled` 视觉上无法区分（同为 opacity-45+not-allowed），与现有站点 `.chip-button:disabled` 行为一致；如 review 认为需区分可给 loading 加 `cursor-progress` 类 P2。
- 提示 2：Tag `onClose` 事件参数类型是 `MouseEvent<HTMLButtonElement>`；antd v5 亦无键盘可达的关闭（antd Tag 关闭按钮为 span，键盘不可达）。本实现升级为真 `<button>`（键盘可达），严格优于 antd，review 可确认取舍。
- 提示 3：Badge 无 `status`（success/error/warning 色点）与 `title` 属性（antd 有），v1 未做，可按 P2 补。
- 提示 4：Button 无 `danger` 变体（antd 有 `danger` + `ghost`），v1 规格未要求；现有站点 danger 语义集中在 Tag/收藏，如 review 认为需要可 P2 补 `danger?: boolean`。
