# Form Lane 交接单（Input / TextArea / Select / Field）

状态：**实现 + 测试全绿**（2026-09-03）
Lane 目录：`src/components/input`、`src/components/select`、`src/components/field`

## 公共 API 清单

### `Input`（`components/input`，对标 antd Input）

`InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "prefix">`

- `prefix?: ReactNode` — 前置节点（搜索图标位）
- `suffix?: ReactNode` — 后置节点
- `size?: "sm" | "md" | "lg"`（默认 `md`）— sm `h-[34px]`、md `h-[42px]`、lg 大搜索框 `min-h-[56px] text-[18px] px-[15px]`（参照 `.search-box`）
- `allowClear?: boolean` — 有值且未禁用时右侧出现「清空」按钮，点击清空、回焦 input，并触发 `onChange`
- `status?: "default" | "error"`（默认 `default`）— error 时 `border-danger`
- 受控 `value` + 非受控 `defaultValue` 回退；原生 input 属性透传；`disabled` 灰化（`opacity-45`）
- 样式：`border-line-input rounded-lg bg-surface`，`focus-within:border-brand focus-within:shadow-focus`，placeholder `text-ink-faint`

### `TextArea`（`components/input`，对标 antd Input.TextArea）

`TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "rows">`

- `rows?: number`（默认 4）
- `maxLength?: number`；`showCount?: boolean` — 与 maxLength 配合，右下角实时字数 `n/max`
- `resize?: "none" | "vertical" | "both"`（默认 `vertical`）
- 样式同 Input：`border-line-input rounded-lg p-[10px_12px] leading-[1.6]`，`focus:border-brand focus:shadow-focus`
- barrel 中以 `Object.assign` 提供 antd 风格别名 `Input.TextArea`

### `Select`（`components/select`，对标 antd Select，自绘弹层）

- `options: SelectOption[]`，`SelectOption = { label: ReactNode; value: string }`
- `value?: string` / `defaultValue?: string` / `onChange?: (value: string) => void`
- `placeholder?: string`（默认「全部」）
- `allowClear?: boolean`（有选中值时触发器内出现清空，点击 `onChange("")`）
- `disabled?: boolean`；`size?: "sm" | "md" | "lg"`（默认 `md`，lg 同大搜索框）
- `label?: ReactNode`（顶部 12px 700 `text-ink-muted`，参照 `.select-wrap`）
- 交互：点击触发器开合；外部 mousedown 关闭；Esc 关闭（复用 `src/hooks/useEscape`）；选项点击选中并关闭
- a11y：触发器 `button[aria-haspopup="listbox"][aria-expanded]`；面板 `role="listbox"`（`absolute top-full mt-[6px] shadow-card max-h-[240px] z-50`）；选项 `role="option"[aria-selected]`，选中项 `text-brand font-bold`，hover `bg-surface-hover`

### `Field`（`components/field`，对标 antd Form.Item 轻量版）

- `label?: ReactNode`；`required?: boolean`（label 前 danger 色 `*`）
- `error?: string | null`（控件下方 13px `text-danger`，`role="alert"`）
- `hint?: string`（13px `text-ink-muted`；有 error 时不显示）
- `children: ReactNode` — 表单控件
- 布局 `grid gap-[6px]`（参照 `.field`）；`useId` 生成 id，children 为单一元素时经 `cloneElement` 写入 `aria-describedby`（error 优先于 hint）

导出类型：`InputProps`、`InputSize`、`InputStatus`、`TextAreaProps`、`TextAreaResize`、`SelectOption`、`SelectProps`、`SelectSize`、`FieldProps`。

## 文件清单

| 文件                                     | 说明                                                                                                                                                                      |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/components/input/Input.tsx`         | Input 实现                                                                                                                                                                |
| `src/components/input/Input.test.tsx`    | 8 用例：渲染/onChange、prefix/suffix、lg 尺寸、受控、allowClear 清空+回焦（受控/非受控）、error、disabled                                                                 |
| `src/components/input/TextArea.tsx`      | TextArea 实现                                                                                                                                                             |
| `src/components/input/TextArea.test.tsx` | 6 用例：默认 4 行/resize、rows+resize 自定义、showCount 计数（初始 0/max + 输入后）、无 showCount 不显示、受控计数、`Input.TextArea` 别名                                 |
| `src/components/input/index.ts`          | barrel：`Input`（附 `Input.TextArea`）、`TextArea` + 类型                                                                                                                 |
| `src/components/select/Select.tsx`       | Select 实现                                                                                                                                                               |
| `src/components/select/Select.test.tsx`  | 10 用例：默认 placeholder「全部」、开合+选中+onChange+关闭、defaultValue/受控、aria-selected、Esc 关闭、外部点击关闭、disabled、allowClear 清空、label、空 options 边缘态 |
| `src/components/select/index.ts`         | barrel                                                                                                                                                                    |
| `src/components/field/Field.tsx`         | Field 实现                                                                                                                                                                |
| `src/components/field/Field.test.tsx`    | 5 用例：label+星号、error 显示/hint 隐藏、无 error 显示 hint、aria-describedby 关联、非元素 children 兜底                                                                 |
| `src/components/field/index.ts`          | barrel                                                                                                                                                                    |

## 关键决策

1. **Input 结构**：外层 `<span>` 包裹（antd affix-wrapper 同款思路）承载边框/焦点环，内部 input `border-0 bg-transparent flex-1 min-w-0`，故焦点态用 `focus-within:` 实现 `border-brand + shadow-focus`（与 `.field textarea:focus` 的 box-shadow 光环一致）。
2. **清除按钮状态跟踪**：非受控模式下用内部 state 镜像 input 值，保证「输入后出现清除按钮、清除后消失」；清除时直接 `input.value = ""`（覆盖非受控 DOM）+ 调用 `onChange`（覆盖受控重渲染）+ `focus()`。
3. **Select 清空控件**：触发器是原生 `<button>`，清空以嵌套 `<span role="button" tabIndex={0} aria-label="清空">` 实现（stopPropagation + Enter/Space 键盘可达）。已知小瑕疵：focusable 元素嵌套于 button，语义上非最优（P2，供 review 评估；替代方案是把触发器改成 `div[role=button]` 或绝对定位外挂按钮）。
4. **Field label 用 `<span>`**：与现有 `.field` 的 `> span` 结构一致（视觉 13px 700 `text-ink-muted`）；未用 `<label htmlFor>` 是因为 children 控件 id 由调用方控制，统一关联走 `aria-describedby`。
5. **size 档位**：sm=34px / md=42px / lg=56px（lg 对齐现有 `.search-box` 的 18px 文本大搜索框）；现有站点只有 42/56 两档，sm 为 antd 语义补齐。
6. **令牌映射**：`#fbfcfa`（原搜索框底色）与 `#1d2924`（原输入文字色）不在 @theme 令牌集内，统一落到最接近的 `bg-surface` / `text-ink`。
7. **node 安全**：`document` 仅在 Select 的 effect（打开弹层时）访问，模块顶层无 window/document。

## 验证证据

- `npx tsc --noEmit 2>&1 | grep -E "src/components/(input|select|field)"` → `no-own-tsc-errors`（其他 lane 目录报错未过滤在视野内，与本 lane 无关）
- `npx vitest run src/components/input src/components/select src/components/field` →
  `Test Files  4 passed (4)` / `Tests  29 passed (29)`

## 给 review / 主流程的备注

- **测试隔离**：`vitest.config.ts` 未开 `globals: true`，RTL 自动 cleanup 不生效；本 lane 四个测试文件均显式 `afterEach(cleanup)`。建议主流程在 Phase 3 于 `vitest.setup.ts` 统一注册 cleanup（属配置文件/主流程职责，本 lane 未改动）。
- 本 lane 未触碰 `src/index.ts`、`src/index.css`、`src/theme/`、`src/hooks/`（只 import）、`src/lib/`、package.json 及任何其他 lane 目录。
