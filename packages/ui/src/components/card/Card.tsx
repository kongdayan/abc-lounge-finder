import { useId } from "react";
import type { HTMLAttributes, ReactNode } from "react";

import { cx } from "../../lib/cx";

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** 标题（可选）；与 extra 同行，justify-between 布局 */
  title?: ReactNode;
  /** 右上角操作区（可选） */
  extra?: ReactNode;
  /** 默认 true：border border-line + shadow-card；false 时无边框无阴影 */
  bordered?: boolean;
  /** 内边距档位：md（默认）= 18px；sm = 14px */
  size?: "sm" | "md";
  /** hover 时 border-brand（参照 .result-card.expanded 的强调态） */
  hoverable?: boolean;
  children?: ReactNode;
}

/**
 * Card：卡片容器（antd Card 模型）。
 * 视觉基线：.topbar / .search-panel / .result-card —— 白底、line 描边、shadow-card、8px 圆角。
 */
export function Card({
  title,
  extra,
  bordered = true,
  size = "md",
  hoverable = false,
  className,
  children,
  ...rest
}: CardProps) {
  const titleId = useId();
  const hasHeader = title != null || extra != null;
  const body = (
    <>
      {hasHeader && (
        <header className="flex items-center justify-between gap-[16px]">
          {title != null && (
            <div id={titleId} className="min-w-0 text-[16px] font-semibold text-ink">
              {title}
            </div>
          )}
          {extra != null && <div className="flex shrink-0 items-center gap-[8px]">{extra}</div>}
        </header>
      )}
      {children != null && <div className={cx(hasHeader && "mt-[12px]")}>{children}</div>}
    </>
  );
  const baseClass = cx(
    "rounded-lg bg-surface",
    bordered && "border border-line shadow-card",
    hoverable && "transition-colors duration-200 hover:border-brand",
    size === "md" ? "p-[18px]" : "p-[14px]",
    className,
  );

  // 有 title 时用 section 并以 aria-labelledby 关联标题（避免无名称 section）；无 title 时用 div（review P2-5）
  if (title == null) {
    return (
      <div data-abc-component="card" className={baseClass} {...rest}>
        {body}
      </div>
    );
  }
  return (
    <section data-abc-component="card" aria-labelledby={titleId} className={baseClass} {...rest}>
      {body}
    </section>
  );
}
