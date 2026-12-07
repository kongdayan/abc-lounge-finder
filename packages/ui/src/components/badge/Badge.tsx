import type { ReactNode } from "react";
import { cx } from "../../lib/cx";

/**
 * Badge —— antd 风格徽标。
 * 独立样式参照现有站点 .filter-badge（品牌绿小 pill）；
 * 传入 children 时以绝对定位叠加在其右上角。
 * a11y 说明：纯装饰 dot 场景计数不可感知，消费方应在包裹元素上补 aria-label/role；
 * 数字徽标与内容之间无语义关联，可传 title 提供提示文案。
 */
export interface BadgeProps {
  /** 数字徽标；count=0 时默认隐藏（showZero 除外） */
  count?: number;
  /** 允许显示 0 */
  showZero?: boolean;
  /** 超过该数字显示 "N+"，默认 99 */
  overflowCount?: number;
  /** 仅显示 8px 圆点（忽略 count） */
  dot?: boolean;
  /** 提示文案（title），透传到计数徽标元素；antd 同款 */
  title?: string;
  children?: ReactNode;
  className?: string;
}

const pillClasses =
  "inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand px-[5px] text-[11px] font-bold leading-none text-surface";

const dotClasses = "inline-block size-2 rounded-full bg-brand";

function formatCount(count: number, overflowCount: number): string {
  return count > overflowCount ? `${overflowCount}+` : String(count);
}

export function Badge({
  count,
  showZero = false,
  overflowCount = 99,
  dot = false,
  title,
  children,
  className,
}: BadgeProps) {
  const hasCount = typeof count === "number" && (count > 0 || (count === 0 && showZero));
  const visible = dot || hasCount;

  const marker = dot ? (
    <span aria-hidden="true" title={title} className={dotClasses} />
  ) : (
    <span title={title} className={pillClasses}>
      {formatCount(count ?? 0, overflowCount)}
    </span>
  );

  // 无徽标内容：有 children 时直接透传 children（不产生额外包裹层）
  if (!visible) {
    return children ?? null;
  }

  if (children === undefined || children === null) {
    // 独立徽标
    return <span className={cx("inline-flex", className)}>{marker}</span>;
  }

  return (
    <span className={cx("relative inline-flex", className)}>
      {children}
      <span className="absolute -right-1 -top-1 inline-flex">{marker}</span>
    </span>
  );
}
