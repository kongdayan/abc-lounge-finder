import type { CSSProperties } from "react";
import { cx } from "../../lib/cx";

export interface SkeletonParagraph {
  /** 段落行数，默认 3 */
  rows?: number;
  /**
   * 行宽配置（plan §2 `paragraph: {rows, width?}`，语义对齐 antd SkeletonParagraph）：
   * - 不传：默认收窄语义——非末行 100% 满宽，末行 w-2/3；
   * - number：仅末行固定宽度（React inline style，number 即 px，如 120 → 120px）；
   * - string：仅末行 CSS 宽度（如 "60%"、"10rem"）；
   * - Array<number | string>：逐行宽度，缺省/越界的行回退为 100% 满宽。
   * 一旦显式传入 width，末行 w-2/3 收窄不再生效。
   */
  width?: number | string | Array<number | string>;
}

export interface SkeletonProps {
  /** 是否启用脉冲动画（animate-pulse），默认 true；prefers-reduced-motion 由全局规则接管 */
  active?: boolean;
  /** 是否渲染标题条，默认 true */
  title?: boolean;
  /** 段落配置，默认 { rows: 3 } */
  paragraph?: SkeletonParagraph;
  className?: string;
}

/**
 * 骨架屏占位（对齐 antd Skeleton 的基础形态）：
 * 标题条 + N 行段落条，颜色 bg-line-soft，根节点 w-fit min-w-0。
 * 段落行宽度经 inline style 应用（非运行时拼 Tailwind 类名，避免 JIT 无法预扫描）。
 */
export function Skeleton({ active = true, title = true, paragraph, className }: SkeletonProps) {
  const rows = paragraph?.rows ?? 3;
  const width = paragraph?.width;

  /** 第 index 行的宽度：width 缺省 → undefined（走默认 w-2/3 收窄）；Array → 逐行；标量 → 仅末行。 */
  const resolveWidth = (index: number): CSSProperties["width"] => {
    if (Array.isArray(width)) return width[index];
    if (width !== undefined && index === rows - 1) return width;
    return undefined;
  };

  return (
    <div className={cx("w-fit min-w-0", active && "animate-pulse", className)}>
      {title && <div className="mb-[10px] h-[20px] w-1/3 rounded bg-line-soft" />}
      {Array.from({ length: rows }, (_, i) => {
        const rowWidth = resolveWidth(i);
        return (
          <div
            key={i}
            className={cx(
              "h-[12px] rounded bg-line-soft",
              i < rows - 1 && "mb-[8px]",
              width === undefined && i === rows - 1 && "w-2/3",
            )}
            style={rowWidth !== undefined ? { width: rowWidth } : undefined}
          />
        );
      })}
    </div>
  );
}
