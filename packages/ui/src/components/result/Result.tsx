import type { ReactNode } from "react";
import { cx } from "../../lib/cx";

export type ResultStatus = "success" | "info" | "warning" | "error";

export interface ResultProps {
  /** 状态图标与配色，默认 "info" */
  status?: ResultStatus;
  /** 主标题（20px 加粗 text-ink） */
  title?: ReactNode;
  /** 副标题（14px text-ink-secondary leading-[1.7]，参照 .dialog-intro） */
  subTitle?: ReactNode;
  /** 操作区（右下方居中 flex gap-8px，参照 .modal-actions） */
  extra?: ReactNode;
  className?: string;
}

const STATUS_COLOR: Record<ResultStatus, string> = {
  success: "text-brand-deep",
  info: "text-brand-deep",
  warning: "text-ink-secondary",
  error: "text-danger",
};

/** 64px 状态图标（stroke 风格，装饰性） */
function StatusIcon({ status }: { status: ResultStatus }) {
  const common = {
    width: 64,
    height: 64,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    "aria-hidden": true,
    className: STATUS_COLOR[status],
  } as const;

  switch (status) {
    case "success":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="10" />
          <path d="m8.5 12.5 2.5 2.5 4.5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "info":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="10" />
          <path d="M12 11v5" strokeLinecap="round" />
          <circle cx="12" cy="8" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "warning":
      return (
        <svg {...common}>
          <path d="M12 4 2.5 20h19L12 4Z" strokeLinejoin="round" />
          <path d="M12 10v4" strokeLinecap="round" />
          <circle cx="12" cy="17" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "error":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="10" />
          <path d="m9 9 6 6M15 9l-6 6" strokeLinecap="round" />
        </svg>
      );
  }
}

/**
 * 结果页（对齐 antd Result）：
 * 状态图标 + 标题 + 副标题 + 操作区，整体垂直居中。
 * 颜色映射：success/info → text-brand-deep，error → text-danger。
 * warning 映射到 text-ink-secondary（灰）：§5/theme 令牌集无琥珀色 warning 令牌（见 reviews/feedback.md P2-3），
 * 按现有令牌取最接近的弱文本色；若主流程在 src/theme/ 新增 --color-warning，需同步更新 STATUS_COLOR。
 */
export function Result({ status = "info", title, subTitle, extra, className }: ResultProps) {
  return (
    <div className={cx("grid justify-items-center gap-[14px] py-8 text-center", className)}>
      <StatusIcon status={status} />
      {title !== undefined && <div className="text-[20px] font-bold text-ink">{title}</div>}
      {subTitle !== undefined && (
        <div className="text-sm leading-[1.7] text-ink-secondary">{subTitle}</div>
      )}
      {extra !== undefined && (
        <div className="mt-[18px] flex justify-center gap-[8px]">{extra}</div>
      )}
    </div>
  );
}
