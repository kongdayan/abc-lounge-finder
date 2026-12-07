import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "../../lib/cx";

export type ButtonType = "primary" | "default" | "text";
export type ButtonSize = "sm" | "md" | "lg";

/**
 * Button —— antd 风格按钮。
 * 视觉参照现有站点 .chip-button / .chip-button.primary / .retry-button / .icon-button：
 * primary=实心品牌绿；default=白底 chip 描边；text=无边框品牌绿文字。
 */
export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> {
  /** 视觉类型（antd 语义）；原生 <button type> 请用 htmlType */
  type?: ButtonType;
  /** 原生 button type，默认 "button"（防止表单误提交） */
  htmlType?: "button" | "submit" | "reset";
  size?: ButtonSize;
  icon?: ReactNode;
  loading?: boolean;
  /** 块级全宽 */
  block?: boolean;
}

const sizeClasses: Record<ButtonSize, string> = {
  sm: "px-2.5 py-1.5 text-[13px]",
  md: "px-3.5 py-2 text-sm",
  lg: "px-4 py-2.5 text-[15px]",
};

const spinnerSize: Record<ButtonSize, string> = {
  sm: "size-3.5",
  md: "size-4",
  lg: "size-[18px]",
};

const typeClasses: Record<ButtonType, string> = {
  primary:
    "border border-brand bg-brand text-surface enabled:hover:border-brand-deep enabled:hover:bg-brand-deep",
  default:
    "border border-line-chip bg-surface text-ink enabled:hover:border-brand enabled:hover:text-brand",
  text: "border border-transparent bg-transparent text-brand enabled:hover:bg-surface-hover",
};

const baseClasses =
  "inline-flex select-none items-center justify-center gap-1.5 rounded-lg font-semibold transition-colors duration-200 " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

// 光标/禁用态视觉与 loading 区分开（antd 语义：loading 保持完整颜色 + 处理中光标）：
// loading → cursor-progress；disabled（非 loading）→ not-allowed + 淡化；其余 → pointer。
// 三者互斥，避免依赖 disabled: 变体与基础工具类的级联顺序。
function stateClasses(loading: boolean, disabled?: boolean): string {
  if (loading) return "cursor-progress";
  if (disabled) return "cursor-not-allowed disabled:opacity-45";
  return "cursor-pointer";
}

function Spinner({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={cx("animate-spin", className)}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
    >
      <circle cx="12" cy="12" r="9" strokeOpacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" strokeLinecap="round" />
    </svg>
  );
}

export function Button({
  type = "default",
  htmlType = "button",
  size = "md",
  icon,
  loading = false,
  block = false,
  disabled,
  // 显式解构 aria-busy：避免经 { ...rest } 覆盖推导值（loading 时强制为 true）
  "aria-busy": ariaBusy,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={htmlType}
      data-type={type}
      data-size={size}
      aria-busy={loading || ariaBusy || undefined}
      disabled={disabled || loading}
      className={cx(
        baseClasses,
        stateClasses(loading, disabled),
        sizeClasses[size],
        typeClasses[type],
        block && "w-full",
        className,
      )}
      {...rest}
    >
      {loading ? <Spinner className={spinnerSize[size]} /> : icon}
      {children}
    </button>
  );
}
