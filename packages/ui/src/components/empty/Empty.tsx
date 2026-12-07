import type { ReactNode } from "react";
import { cx } from "../../lib/cx";

export interface EmptyProps {
  /** 描述文案，默认「暂无数据」；传 false/null/空串等 falsy 值可隐藏描述、仅渲染图标（对齐 antd description={false} 语义） */
  description?: ReactNode;
  /** 自定义图标（默认内置灰色 48px 图形，text-ink-faint） */
  icon?: ReactNode;
  className?: string;
}

/** 默认占位图标：打开的箱子（48px，stroke 风格，装饰性） */
function DefaultEmptyIcon() {
  return (
    <svg
      width="48"
      height="48"
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
      className="text-ink-faint"
    >
      <rect x="8" y="16" width="32" height="20" rx="4" />
      <path d="M8 24h9l3 4h8l3-4h9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M18 16l2-6h8l2 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * 空状态占位（对齐 antd Empty，视觉参照现有 .empty-state）：
 * 垂直居中，min-height 280px，图标 + 14px 描述。
 */
export function Empty({ description = "暂无数据", icon, className }: EmptyProps) {
  return (
    <div
      className={cx(
        "grid min-h-[280px] place-items-center gap-[10px] text-center text-ink-muted",
        className,
      )}
    >
      {icon ?? <DefaultEmptyIcon />}
      {description ? <p className="m-0 text-sm">{description}</p> : null}
    </div>
  );
}
