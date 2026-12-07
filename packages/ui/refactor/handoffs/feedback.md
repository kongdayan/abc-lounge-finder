# Handoff — lane: feedback

- Lane 组件：Empty、Spin、Skeleton、Result、Highlight
- 实现方：worker sub-agent（feedback lane）
- 状态：**实现完成，tsc + vitest 全绿**
- 规范依据：`refactor/plan.md` §2（组件规格）、§5（令牌）、§7（编码规范）

## 1. 公共 API 清单

### Empty（`src/components/empty/Empty.tsx`）

```ts
export interface EmptyProps {
  description?: ReactNode; // 默认「暂无数据」，14px
  icon?: ReactNode; // 默认内置 48px 灰色 stroke svg（text-ink-faint，aria-hidden）
  className?: string;
}
export function Empty(props: EmptyProps): JSX.Element;
```

布局对齐现有 `.empty-state`：`grid place-items-center gap-[10px] min-h-[280px] text-ink-muted`，描述为 `<p>`。

### Spin（`src/components/spin/Spin.tsx`）

```ts
export type SpinSize = "sm" | "md" | "lg"; // 16 / 24 / 32px，默认 md
export interface SpinProps {
  size?: SpinSize;
  tip?: ReactNode; // 出现时容器 role="status" aria-live="polite"（antd Spin 同款 a11y 模式）
  children?: ReactNode; // 传入则进入包裹遮罩模式
  className?: string;
}
export function Spin(props: SpinProps): JSX.Element;
```

- 独立模式：圆环 spinner（内联 svg，`animate-spin text-brand`，装饰性 aria-hidden）+ 可选 tip（`text-sm text-ink-muted`）。
- 包裹模式：外层 `relative`，children 层 `opacity-60 pointer-events-none`，覆盖层 `absolute inset-0 grid place-items-center bg-surface/70` 居中 spinner + tip。

### Skeleton（`src/components/skeleton/Skeleton.tsx`）

```ts
export interface SkeletonParagraph {
  rows?: number;
} // 默认 3；最后一行 w-2/3
export interface SkeletonProps {
  active?: boolean; // 默认 true → animate-pulse（reduced-motion 由 index.css 全局规则接管）
  title?: boolean; // 默认 true：w-1/3 h-[20px] rounded bg-line-soft mb-[10px]
  paragraph?: SkeletonParagraph;
  className?: string;
}
export function Skeleton(props: SkeletonProps): JSX.Element;
```

段落行 `h-[12px] rounded bg-line-soft`，行间 8px（末行无行距，宽度 2/3）；根节点 `w-fit min-w-0`。

### Result（`src/components/result/Result.tsx`）

```ts
export type ResultStatus = "success" | "info" | "warning" | "error"; // 默认 "info"
export interface ResultProps {
  status?: ResultStatus;
  title?: ReactNode; // 20px font-bold text-ink
  subTitle?: ReactNode; // 14px text-ink-secondary leading-[1.7]（参照 .dialog-intro）
  extra?: ReactNode; // mt-[18px] flex justify-center gap-[8px]（参照 .modal-actions）
  className?: string;
}
export function Result(props: ResultProps): JSX.Element;
```

64px stroke 图标 + 颜色映射：success/info → `text-brand-deep`，warning → `text-ink-secondary`，error → `text-danger`；整体 `grid justify-items-center gap-[14px] py-8 text-center`。

### Highlight（`src/components/highlight/Highlight.tsx`）

```ts
export interface HighlightProps {
  value: string; // 原文本
  query: string; // 搜索词；空串/纯空白/无匹配时原样渲染
}
export function Highlight(props: HighlightProps): JSX.Element;
```

`indexOf` 循环切分（大小写不敏感、多处匹配、不依赖正则 → 对正则特殊字符天然免疫）；匹配片段渲染为 `<mark className="bg-mark rounded-[4px] px-[2px] text-inherit">`，与宿主 `mark` 全局样式一致。

## 2. 文件清单（本 lane 边界内，共 15 个文件）

| 文件                                          | 说明                                                 |
| --------------------------------------------- | ---------------------------------------------------- |
| `src/components/empty/Empty.tsx`              | 实现                                                 |
| `src/components/empty/Empty.test.tsx`         | 6 用例                                               |
| `src/components/empty/index.ts`               | barrel（Empty + EmptyProps）                         |
| `src/components/spin/Spin.tsx`                | 实现                                                 |
| `src/components/spin/Spin.test.tsx`           | 9 用例                                               |
| `src/components/spin/index.ts`                | barrel（Spin + SpinProps/SpinSize）                  |
| `src/components/skeleton/Skeleton.tsx`        | 实现                                                 |
| `src/components/skeleton/Skeleton.test.tsx`   | 5 用例                                               |
| `src/components/skeleton/index.ts`            | barrel（Skeleton + SkeletonProps/SkeletonParagraph） |
| `src/components/result/Result.tsx`            | 实现                                                 |
| `src/components/result/Result.test.tsx`       | 8 用例                                               |
| `src/components/result/index.ts`              | barrel（Result + ResultProps/ResultStatus）          |
| `src/components/highlight/Highlight.tsx`      | 实现                                                 |
| `src/components/highlight/Highlight.test.tsx` | 8 用例                                               |
| `src/components/highlight/index.ts`           | barrel（Highlight + HighlightProps）                 |

未触碰：`src/index.ts`（总 barrel 已含本 lane 五条 re-export）、`src/index.css`、`src/theme/`、`src/hooks/`、`src/lib/`、`package.json`、其他 lane 目录。

## 3. 关键决策

1. **纯展示组件不做受控/非受控模式**：本 lane 5 个组件均为状态展示/排版组件（无表单语义），§2 中「受控+非受控」规则仅适用于 form/overlay/nav lane 的输入类组件；它们均无 value/onChange 语义。
2. **无交互元素 → 无焦点环**：本 lane 组件无可聚焦元素（无 button/link/input），故未使用 `focus-visible:outline-*`（§7-4 焦点环要求适用于交互元素）；交互性打磨项（如 Empty 内嵌操作按钮）留给消费方组合。
3. **Spin 的 a11y 模式**：仅当 `tip` 存在时暴露 `role="status" aria-live="polite"`（对齐 antd），避免无意义的空 live region。
4. **Highlight 不依赖正则**：`indexOf` 切分，query 含 `.`、`+` 等正则特殊字符时按字面量匹配（测试覆盖）。
5. **测试文件统一 `afterEach(cleanup)`**：vitest 未开 `globals: true`，`@testing-library/react` 的自动 cleanup 不生效，若不手动 cleanup，同一文件内多次 render 会在 `document.body` 累积导致 `getByRole/getByText` 命中多元素。此为文件边界内的标准写法，不影响配置。
6. **Skeleton 末行无行距**：规格「每行 mb-[8px]」按行距语义实现（末行不保留底部外边距），视觉与规格一致。
7. **node 安全**：模块顶层仅定义常量对象（`SPIN_PX`、`STATUS_COLOR`、`MARK_CLASS`），无 `window`/`document` 访问；默认图标以函数组件形式延迟到渲染期创建。

## 4. 验证证据

### tsc（本 lane 作用域）

```
$ npx tsc --noEmit 2>&1 | grep -E "src/components/(empty|spin|skeleton|result|highlight)" || echo no-own-tsc-errors
no-own-tsc-errors
```

（完整 `npx tsc --noEmit` 当前亦无任何输出，即全仓 0 错误。）

### vitest（本 lane 5 个目录）

```
$ npx vitest run src/components/empty src/components/spin src/components/skeleton src/components/result src/components/highlight

 Test Files  5 passed (5)
      Tests  36 passed (36)
```

覆盖点：渲染 / 默认值 / 自定义 props / 尺寸映射（Spin 16/24/32、Result 64px 图标、Empty 48px 图标）/ a11y 属性（aria-hidden 图标、role=status+aria-live）/ 包裹模式遮罩 / 边缘态（空 query、空 value、无匹配、rows 自定义、title=false、active=false、icon-only Result）/ 正则特殊字符免疫 / 令牌类名契约（bg-line-soft、bg-mark、text-brand-deep、bg-surface/70 等）。

## 5. 未完成项 / 移交 review 的提示

- 无未完成项。
- review 时建议重点核对：① §5 令牌使用是否有遗漏的硬编码色值（本 lane 未使用任何 hex）；② Result warning 用 `text-ink-secondary`（无「warning 橙」令牌，现有 styles.css 亦无该色，按 §5 现有令牌取最接近的弱文本色）——如 review 认为应新增 warning 令牌，属主题层决策，需主流程在 `src/theme/` 统一处理，本 lane 不越界。
