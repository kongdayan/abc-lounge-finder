import {
  useRef,
  useState,
  type ChangeEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { cx } from "../../lib/cx";

export type InputSize = "sm" | "md" | "lg";
export type InputStatus = "default" | "error";

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "size" | "prefix"> {
  /** 前置图标/节点（参照现有 .search-box 的图标位） */
  prefix?: ReactNode;
  /** 后置图标/节点 */
  suffix?: ReactNode;
  size?: InputSize;
  /** 有值时显示清除按钮 */
  allowClear?: boolean;
  status?: InputStatus;
}

// padding 完整收进各尺寸档位，避免与基础类 px 冲突（同一属性同一时刻仅一个类生效）
const sizeClasses: Record<InputSize, string> = {
  sm: "h-[34px] px-[10px] text-[14px]",
  md: "h-[42px] px-[10px] text-[14px]",
  // 大搜索框（参照现有 .search-box）
  lg: "min-h-[56px] px-[15px] text-[18px]",
};

function hasValue(value: string | number | readonly string[] | undefined | null): boolean {
  return value !== undefined && value !== null && value !== "";
}

/** 文本输入框（对标 antd Input）：受控 value + 非受控 defaultValue 回退 */
export function Input({
  prefix,
  suffix,
  size = "md",
  allowClear,
  status = "default",
  value,
  defaultValue,
  onChange,
  disabled,
  className,
  ...rest
}: InputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isControlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState<string>(
    defaultValue != null ? String(defaultValue) : "",
  );
  const current = isControlled ? String(value) : uncontrolledValue;
  const showClear = Boolean(allowClear) && !disabled && hasValue(current);

  function handleNativeChange(event: ChangeEvent<HTMLInputElement>) {
    if (!isControlled) setUncontrolledValue(event.target.value);
    onChange?.(event);
  }

  function handleClear() {
    const input = inputRef.current;
    if (!input) return;
    // 先直接置空 DOM value，再走与用户输入一致的 handleNativeChange 分发 onChange：
    // 受控分支靠 onChange 让父级回设 value，非受控分支由 handleNativeChange 更新内部 state。
    input.value = "";
    // 手工构造事件形状（含 target/currentTarget/preventDefault，避免消费者读 currentTarget 得 null）。
    const clearEvent = {
      target: input,
      currentTarget: input,
      bubbles: true,
      cancelable: false,
      preventDefault() {},
      stopPropagation() {},
    } as unknown as ChangeEvent<HTMLInputElement>;
    handleNativeChange(clearEvent);
    input.focus();
  }

  return (
    <span
      onClick={() => inputRef.current?.focus()}
      className={cx(
        "inline-flex w-full min-w-0 items-center gap-[10px] rounded-lg border bg-surface transition-colors duration-150",
        "focus-within:shadow-focus",
        // 错误态聚焦时保留 danger 边框语义，避免 focus-within:border-brand 覆盖 border-danger
        status === "error"
          ? "border-danger focus-within:border-danger"
          : "border-line-input focus-within:border-brand",
        sizeClasses[size],
        disabled && "cursor-not-allowed opacity-45",
        className,
      )}
    >
      {prefix}
      <input
        ref={inputRef}
        value={isControlled ? current : undefined}
        defaultValue={isControlled ? undefined : defaultValue}
        onChange={handleNativeChange}
        disabled={disabled}
        className="min-w-0 flex-1 border-0 bg-transparent text-ink outline-none placeholder:text-ink-faint"
        {...rest}
      />
      {suffix}
      {showClear && (
        <button
          type="button"
          aria-label="清空"
          onClick={handleClear}
          className="grid size-[22px] shrink-0 cursor-pointer place-items-center rounded-full text-ink-faint transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      )}
    </span>
  );
}
