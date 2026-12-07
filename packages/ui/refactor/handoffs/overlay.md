# overlay lane 交接单（Modal / ErrorBoundary）

> lane: `overlay` · 阶段：实现（第 1 段） · 状态：**已完成，本 lane 全绿**

## 公共 API 清单

### Modal（`src/components/modal`）

对标 antd Modal 的 v1 子集，视觉参照现有 `.modal-overlay` / `.modal` / `FeedbackDialog`。

```ts
export interface ModalProps {
  open: boolean; // 受控开关
  onClose: () => void; // 关闭按钮 / Esc / 遮罩点击（maskClosable 时）
  title?: ReactNode; // 字符串 → aria-label；非字符串 → aria-labelledby
  footer?: ReactNode | null; // 默认 null；提供时右对齐 flex gap-[8px] mt-[18px]
  width?: number | string; // 默认 560；number 按 px，string 原样（如 "60%"）
  maskClosable?: boolean; // 默认 true
  children?: ReactNode;
}
export function Modal(props: ModalProps): ReactElement;
```

行为要点：

- closed 时渲染 `null`；open 时遮罩 `fixed inset-0 z-[100] grid place-items-center p-5 bg-mask`，对话框 `role="dialog" aria-modal="true"`、`bg-surface border-line rounded-modal shadow-modal`、`max-h-[calc(100dvh-40px)] overflow-auto`；
- Esc 关闭、焦点陷阱、关闭后焦点归还：复用 `src/hooks/useEscape` + `src/hooks/useFocusTrap`（未复制实现）；
- 遮罩关闭只响应「遮罩本身」的 mousedown（`event.target === event.currentTarget`），对话框内部点击不关闭；
- 有 title 时 header（`border-b border-line-soft pb-[14px]`，标题 20px `text-brand-deep`）+ 右上 34px 关闭按钮（`.icon-button` 同款：`border-line-chip`/`hover:border-brand hover:text-brand`，内联 × svg `aria-hidden`，`aria-label="关闭"`）；
- 焦点环统一 `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand`；
- 样式全部 @theme 令牌工具类，无硬编码色值；模块顶层无 window/document 访问。

### ErrorBoundary（`src/components/error-boundary`）

```ts
export interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;                                  // 静态兜底（优先级最高）
  fallbackRender?: (error: Error, reset: () => void) => ReactNode;
  onError?: (error: Error, info: React.ErrorInfo) => void;
}
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> { ... }
```

行为要点：

- `getDerivedStateFromError` 把 error 存入 state，`fallbackRender` 因此能拿到 `error`；`componentDidCatch` 仅调用 `onError`，**不自行写 console.error**（避免与 React 自带日志重复）；
- 兜底优先级：`fallback` > `fallbackRender` > 内置兜底；
- 内置兜底：居中块（× 圆 svg 48px `text-danger` + 「出了点问题」15px 600 `text-ink` + `error.message` 13px `text-ink-muted` + 重试按钮）；
- 重试按钮：`.chip-button` 同款 Tailwind 内联 `<button>`（`onClick=reset`）——**未 import Button**（basic lane 并行实现中，遵守 lane 边界）；
- `reset` 置空 error 状态即可恢复渲染。

## 文件清单（本 lane 全部改动）

| 文件                                                   | 说明                                                                   |
| ------------------------------------------------------ | ---------------------------------------------------------------------- |
| `src/components/modal/Modal.tsx`                       | Modal 实现                                                             |
| `src/components/modal/Modal.test.tsx`                  | 10 个用例（渲染/aria/关闭按钮/Esc/遮罩/焦点陷阱与归还/footer/width）   |
| `src/components/modal/index.ts`                        | barrel：`Modal` + `ModalProps`                                         |
| `src/components/error-boundary/ErrorBoundary.tsx`      | ErrorBoundary 实现 + 内置兜底                                          |
| `src/components/error-boundary/ErrorBoundary.test.tsx` | 5 个用例（正常渲染/默认兜底+onError/重试恢复/fallback/fallbackRender） |
| `src/components/error-boundary/index.ts`               | barrel：`ErrorBoundary` + `ErrorBoundaryProps`                         |
| `refactor/handoffs/overlay.md`                         | 本交接单                                                               |

未触碰：`src/index.ts`、`src/index.css`、`src/theme/`、`src/hooks/`、`src/lib/`、配置文件、其他 lane 目录。

## 关键决策

1. **动态 width 用内联 `style.maxWidth`**（number → `px`，string 原样）；其余样式全部 Tailwind 令牌类。理由：任意类名拼接无法被 Tailwind 静态扫描，内联 style 是 antd 同款做法且可被 `toHaveStyle` 断言。
2. **非字符串 title 走 `aria-labelledby`（`useId`）**，字符串 title 走 `aria-label`（空串标题也降级到 labelledby）。
3. **遮罩关闭用 `onMouseDown` + target 判定**（而非 onClick）：避免对话框内选中文本拖出后的误关闭。
4. **ErrorBoundary 不写 console.error**：错误收集交给 `onError`；测试侧 `vi.spyOn(console, "error")` 抑制 React 自带日志。
5. **测试文件显式 `afterEach(cleanup)`**：包级 `vitest.config.ts` 未开 `globals: true`（配置文件归主流程管，lane 不改），RTL 的自动清理不会注册，不显式 cleanup 会跨用例 DOM 残留（`getByRole` 多命中）。
6. **测试组件类型细节**：必定抛错的 `Boom` 显式标注 `ReactElement` 返回类型（纯 throw 函数推断为 `never`，不是合法 JSX 组件返回类型）；`fallbackRender` 捕获对象 `received` 初始化为 `{}` 满足 strict definite-assignment。

## 验证证据（本 lane）

```
$ cd packages/ui && npx tsc --noEmit 2>&1 | grep -E "src/components/(modal|error-boundary)" || echo no-own-tsc-errors
no-own-tsc-errors

$ cd packages/ui && npx vitest run src/components/modal src/components/error-boundary
 Test Files  2 passed (2)
      Tests  15 passed (15)
```

（tsc 为全包检查后按本 lane 目录过滤；其他 lane 并行期间的报错不在本 lane 范围。）

## 未完成项 / 给 review 的提示

- 无未完成项。
- 提示 1：Modal 关闭按钮仅在「有 title」时出现（规格如此约定）；无 title 的 Modal 仅能靠 Esc / maskClosable 关闭，review 可评估是否 P2 加常显关闭按钮。
- 提示 2：Modal 不支持 `destroyOnClose` 语义（closed 时 render null 已等价）；动画（淡入/缩放）v1 未做，受全局 reduced-motion 约束可后续补。
- 提示 3：ErrorBoundary 的 `reset` 后若子组件仍持续抛错会再次进入兜底（React 语义使然），无额外防抖。
