import type { ReactNode } from "react";
import { cx } from "../../lib/cx";

export type SpinSize = "sm" | "md" | "lg";

export interface SpinProps {
  /** 尺寸：16 / 24 / 32px，默认 md */
  size?: SpinSize;
  /** 加载提示文案（出现时容器 role="status" aria-live="polite"） */
  tip?: ReactNode;
  /** 传入子元素时进入包裹遮罩模式：子元素降低不透明度并 inert，覆盖半透明表面层 */
  children?: ReactNode;
  className?: string;
}

const SPIN_PX: Record<SpinSize, number> = { sm: 16, md: 24, lg: 32 };

/** 内联圆环 spinner（stroke 风格，动画由 animate-spin 提供，装饰性） */
function Spinner({ px }: { px: number }) {
  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="animate-spin text-brand"
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path
        d="M12 2a10 10 0 0 1 10 10"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * 加载指示（对齐 antd Spin）：
 * 独立模式 = 圆环 + 可选 tip；
 * 包裹模式 = 子元素 opacity-60 + inert（移出 Tab 序与可访问性树，React 19 原生 boolean 属性）
 * + 半透明表面覆盖层（bg-surface/70）居中 spinner；无 tip 时覆盖层 aria-hidden（纯装饰，
 * 避免暴露空容器），有 tip 时覆盖层承载 role="status" aria-live="polite" 公告。
 */
export function Spin({ size = "md", tip, children, className }: SpinProps) {
  const px = SPIN_PX[size];
  const liveProps = tip ? { role: "status" as const, "aria-live": "polite" as const } : {};

  if (children === undefined) {
    return (
      <span {...liveProps} className={cx("inline-flex flex-col items-center gap-2", className)}>
        <Spinner px={px} />
        {tip !== undefined && <span className="text-sm text-ink-muted">{tip}</span>}
      </span>
    );
  }

  return (
    <div className={cx("relative", className)}>
      {/* inert：loading 期间将 children 移出 Tab 序/可访问性树，与 pointer 通道被 overlay 拦截保持一致 */}
      <div inert className="pointer-events-none opacity-60">
        {children}
      </div>
      <div
        {...liveProps}
        aria-hidden={tip ? undefined : true}
        className="absolute inset-0 grid place-items-center bg-surface/70"
      >
        <span className="inline-flex flex-col items-center gap-2">
          <Spinner px={px} />
          {tip !== undefined && <span className="text-sm text-ink-muted">{tip}</span>}
        </span>
      </div>
    </div>
  );
}
