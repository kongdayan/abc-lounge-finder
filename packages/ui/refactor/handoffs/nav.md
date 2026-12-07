# nav lane 交接单（Phase 2 · 实现阶段）

- Lane：`nav`
- 组件：`Pagination`、`Tabs`
- 实现者：worker sub-agent（nav lane，第二轮续作）
- 日期：2026-09-03

## 公共 API 清单

### Pagination（`src/components/pagination/Pagination.tsx`）

```ts
export interface PaginationProps {
  current: number; // 当前页码（1 起）；越界时展示按末页收敛
  total: number; // 数据总条数
  pageSize?: number; // 默认 10；总页数 = ceil(total / pageSize)
  onChange?: (page: number) => void; // 受控；点击当前页不触发
  size?: "sm" | "md"; // 默认 "md"（md=36px / sm=30px 按钮）
  disabled?: boolean; // 禁用整个分页器
}
export type PaginationSize = "sm" | "md";
export function Pagination(props: PaginationProps): JSX.Element;
```

行为要点：

- 渲染 `<nav aria-label="pagination">`，flex gap-[8px]；上一页（chevron-left svg，aria-label="上一页"）+ 页码 + 下一页（chevron-right，aria-label="下一页"）。
- 页码逻辑（antd 风格）：总页数 ≤7 全部显示；否则恒显示 1、末页、当前页 ±1，其余为「…」（`<span aria-hidden class="text-ink-faint">`）。
- 页码按钮 chip 风格（对齐 `.chip-button` / `.load-more`）：`rounded-lg border-line-chip bg-surface text-[14px] font-semibold text-ink`，hover（仅启用态）`hover:border-brand hover:text-brand`；当前页 `bg-brand text-surface border-brand` + `aria-current="page"`。
- 边界：current=1 上一页禁用、末页下一页禁用、`total=0` 时渲染空 nav（无按钮）；禁用态 `opacity-45 cursor-not-allowed`（原生 `disabled` 属性）。
- 焦点环：`focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand`。

### Tabs（`src/components/tabs/Tabs.tsx`）

```ts
export interface TabItem {
  key: string;
  label: ReactNode;
  disabled?: boolean;
  children?: ReactNode; // 激活时渲染在内容区
}
export interface TabsProps {
  items: TabItem[];
  activeKey?: string; // 受控（传入后由调用方维护）
  onChange?: (key: string) => void;
  defaultActiveKey?: string; // 非受控初始激活项；缺省为第一个未禁用项
  size?: "sm" | "md"; // 默认 "md"（15px pb-[10px] / sm 14px pb-[8px]）
}
export type TabsSize = "sm" | "md";
export function Tabs(props: TabsProps): JSX.Element;
```

行为要点：

- 受控/非受控双模式（`activeKey !== undefined` 判定受控）；点击已激活项不触发 onChange。
- tab 栏：`role="tablist"`，`flex gap-[24px] border-b border-line`；tab 按钮 `role="tab" aria-selected`，非激活 `text-ink-secondary`（hover 仅启用态 `text-brand`），激活 `text-brand-deep` + 底部品牌下划线（`absolute bottom-[-1px] h-[2px] rounded-full bg-brand`，aria-hidden）；禁用 `text-ink-faint cursor-not-allowed` + 原生 `disabled`。
- 内容区：仅激活项有 `children` 时渲染 `role="tabpanel"`（`mt-[14px]`），`aria-labelledby` 关联激活 tab，激活 tab 反向 `aria-controls`（id 由 `useId` 生成，多实例安全）。
- 键盘：ArrowLeft/ArrowRight 在可用 tab 间循环切换（跳过禁用项）并移动焦点、触发选中（P2 项已实现）；焦点环同上。
- 空 items：渲染空 tablist，不崩溃、无内容区。

## 文件清单（本 lane 全部改动）

| 文件                                            | 说明               |
| ----------------------------------------------- | ------------------ |
| `src/components/pagination/Pagination.tsx`      | 实现               |
| `src/components/pagination/Pagination.test.tsx` | 13 个用例          |
| `src/components/pagination/index.ts`            | barrel（重写占位） |
| `src/components/tabs/Tabs.tsx`                  | 实现               |
| `src/components/tabs/Tabs.test.tsx`             | 13 个用例          |
| `src/components/tabs/index.ts`                  | barrel（重写占位） |

未触碰：`src/index.ts`（总 barrel 已预置两组件导出）、`src/index.css`、`src/theme/`、`src/hooks/`、`src/lib/`、`package.json`、其他 lane 目录。仅复用 `src/lib/cx.ts`。

## 关键决策

1. **受控模型**：Pagination 完全受控（`current` 必填 + `onChange`），与 antd 一致；越界 `current` 展示时收敛到 `[1, totalPages]`（onChange 仍传真实点击页）。
2. **点击当前页不触发 onChange**（antd 语义：页码未变化无事件）；当前页按钮保持可聚焦（不 `disabled`），仅无动作。
3. **hover 样式用 `enabled:hover:*` 变体**：避免禁用按钮浏览器仍应用 `:hover` 导致描边变色。
4. **Pagination `showSizeChanger` 未实现**：plan §2 标注 v1 为 `?: false`（即不做），保持范围。
5. **`total=0`**：渲染空 `<nav>`（保留语义容器、无按钮），避免布局塌陷。
6. **Tabs 键盘焦点模型**：所有 tab 可 tab 到达（未做 roving tabindex），叠加 Arrow 键循环切换；简单且无焦点陷阱风险。
7. **Tabs 选中项被禁用/移除时不自动回退**（与 antd 一致，由调用方负责 items/activeKey 一致性）；`defaultActiveKey` 仅挂载时计算一次。
8. **箭头键查找下一个 tab 用 DOM 属性匹配（`data-tab-key`）**，避免 CSS 选择器对特殊 key 的转义问题。
9. **测试文件内手动 `afterEach(cleanup)`**：vitest 配置未开 `globals: true`，RTL 的自动 cleanup 不生效（依赖全局 `afterEach`）；不改配置文件的前提下在测试文件内显式注册。**注意：其他 lane 的测试文件大概率遇到同样问题，建议主流程统一处理（vitest `globals: true` 或各 lane 测试文件自带 cleanup）。**
10. 样式全部来自 `@theme` 令牌（`bg-brand`/`text-ink`/`border-line`/`border-line-chip`/`text-ink-faint`/`text-ink-secondary`/`text-brand-deep`/`bg-surface`/`bg-brand`…），组件文件零硬编码色值；图标为内联 stroke svg（`aria-hidden` + `focusable="false"`）。

## 验证证据

```
$ cd /Users/wenyankong/Projects/abc-lounge-finder/packages/ui && npx tsc --noEmit 2>&1 | grep -E "src/components/(pagination|tabs)" || echo no-own-tsc-errors
no-own-tsc-errors

$ cd /Users/wenyankong/Projects/abc-lounge-finder/packages/ui && npx vitest run src/components/pagination src/components/tabs
 Test Files  2 passed (2)
      Tests  26 passed (26)
```

- 全包 tsc 当前剩余 2 个报错均在 **form lane**（Input `prefix` 类型不兼容），与本 lane 无关（按并行约定忽略）。
- 测试覆盖：渲染 / 页码与省略号逻辑 / 前后翻页 / 当前页标记 / 禁用 / 受控切换 / 方向键 / 空态 / 尺寸 / a11y 关联（aria-current、aria-selected、aria-labelledby、aria-controls、aria-label）。

## 未完成项

无（两组件实现 + 测试 + barrel 均完成并全绿）。

## 给 reviewer 的提示

- 重点核对：省略号边界（current=2 / 总页数 8~10 附近的条目序列）、受控/非受控边界（`activeKey` 传入空字符串 `""` 视为受控且无选中项——与 antd 行为一致）、Tabs 空 items。
- `src/components/pagination/Pagination.tsx` 中 `idleButtonClass` 与页码按钮类的样式拼接可复核是否符合 §7 一致性要求。
