import type { MouseEvent, ReactNode } from "react";
import { cx } from "../../lib/cx";

export type TagColor = "default" | "brand" | "danger";

/**
 * Tag —— antd 风格标签，pill 圆角。
 * 视觉参照现有站点 .badge（default）/ .release-tag（brand）；danger 复用品牌红语义。
 */
export interface TagProps {
  color?: TagColor;
  closable?: boolean;
  /** 关闭按钮点击回调（点击已 stopPropagation，不会冒泡到外层容器） */
  onClose?: (event: MouseEvent<HTMLButtonElement>) => void;
  /** 关闭按钮的可访问名称（aria-label），默认 "Close"；中文语境请传如 "关闭" */
  closeLabel?: string;
  children?: ReactNode;
  className?: string;
  title?: string;
}

const colorClasses: Record<TagColor, string> = {
  default: "border-line bg-surface text-ink-secondary",
  brand: "border-brand-line bg-brand-soft text-brand-deep",
  danger: "border-danger bg-danger-soft text-danger",
};

const baseClasses =
  "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-[13px] font-bold";

export function Tag({
  color = "default",
  closable = false,
  onClose,
  closeLabel = "Close",
  children,
  className,
  title,
}: TagProps) {
  return (
    <span
      data-color={color}
      title={title}
      className={cx(baseClasses, colorClasses[color], className)}
    >
      {children}
      {closable && (
        <button
          type="button"
          aria-label={closeLabel}
          className="-mr-1 grid size-4 shrink-0 place-items-center rounded-full transition-colors duration-200 hover:bg-ink/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          onClick={(event) => {
            event.stopPropagation();
            onClose?.(event);
          }}
        >
          <svg
            aria-hidden="true"
            className="size-3"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      )}
    </span>
  );
}
