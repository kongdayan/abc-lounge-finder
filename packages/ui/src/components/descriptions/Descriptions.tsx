import type { ReactNode } from "react";

import { cx } from "../../lib/cx";

export interface DescriptionsItem {
  /** 行标签（84px 列，13px 700 text-ink-muted） */
  label: ReactNode;
  /** 行内容（15px text-ink，可换行） */
  value: ReactNode;
  /** 左侧 24px 图标槽（text-brand，装饰性 aria-hidden） */
  icon?: ReactNode;
}

export interface DescriptionsProps {
  items: readonly DescriptionsItem[];
  /** 列数：1（默认单列）/ 2（sm 断点起双列） */
  column?: 1 | 2;
  /** 默认 true：每行底部 border-line-soft 分隔线（参照 .info-list） */
  bordered?: boolean;
  className?: string;
}

/**
 * Descriptions：描述列表（antd Descriptions 模型，dl/dt/dd 语义）。
 * 行布局与现有 .info-list 一致：24px 图标 | 84px 标签 | 自适应内容。
 */
export function Descriptions({ items, column = 1, bordered = true, className }: DescriptionsProps) {
  if (items.length === 0) return null;

  return (
    <dl
      data-abc-component="descriptions"
      className={cx("m-0 grid", column === 2 && "sm:grid-cols-2", className)}
    >
      {items.map((item, index) => (
        <div
          key={index}
          className={cx(
            "grid min-h-[44px] grid-cols-[24px_84px_minmax(0,1fr)] items-center gap-[8px]",
            bordered && "border-b border-line-soft",
          )}
        >
          {/* dl content model：dl 内 div 只允许包裹 dt/dd 组，装饰性 icon 因此并入 dt；
              dt 跨前两列 + 内网格 [24px_84px] 保持 24px/84px 视觉列（review P2-3） */}
          <dt className="col-span-2 m-0 grid min-w-0 grid-cols-[24px_84px] items-center gap-[8px] text-[13px] font-bold text-ink-muted">
            <span aria-hidden="true" className="flex items-center text-brand">
              {item.icon}
            </span>
            <span className="min-w-0">{item.label}</span>
          </dt>
          <dd className="m-0 min-w-0 break-words text-[15px] text-ink">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
