import { cx } from "../../lib/cx";

export type PaginationSize = "sm" | "md";

export interface PaginationProps {
  /** 当前页码（1 起）；若超出总页数，展示时按末页收敛 */
  current: number;
  /** 数据总条数 */
  total: number;
  /** 每页条数，默认 10（总页数 = ceil(total / pageSize)） */
  pageSize?: number;
  /** 页码变更回调（受控：由调用方更新 current）；点击当前页不触发 */
  onChange?: (page: number) => void;
  /** 尺寸，默认 "md" */
  size?: PaginationSize;
  /** 禁用整个分页器 */
  disabled?: boolean;
}

type PageEntry = number | "ellipsis";

/**
 * 页码展示逻辑（antd 风格，页数紧凑时收口）：
 * - 总页数 ≤ 7：全部显示
 * - 否则恒显示 1、末页、当前页 ±1；两侧被折叠区若恰好只有 1 页则补全该页
 *   （避免 totalPages 恰在 8~10 时「1 … 3」式单页断点，见 review P2-3），否则以省略号占位
 */
function buildPageEntries(current: number, totalPages: number): PageEntry[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const entries: PageEntry[] = [1];
  const pushHiddenBlock = (hiddenStart: number, hiddenEnd: number) => {
    const count = hiddenEnd - hiddenStart + 1;
    if (count <= 0) return;
    if (count === 1) entries.push(hiddenStart);
    else entries.push("ellipsis");
  };
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  pushHiddenBlock(2, start - 1);
  for (let page = start; page <= end; page += 1) entries.push(page);
  pushHiddenBlock(end + 1, totalPages - 1);
  entries.push(totalPages);
  return entries;
}

function ChevronLeftIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

function ChevronRightIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

export function Pagination({
  current,
  total,
  pageSize = 10,
  onChange,
  size = "md",
  disabled = false,
}: PaginationProps) {
  // 防御：0<pageSize<1（如 0.5）经 floor 会得 0 使 totalPages=Infinity，故下限收敛到 1（review P2-5）
  const safePageSize = pageSize > 0 ? Math.max(1, Math.floor(pageSize)) : 10;
  const totalPages = total > 0 ? Math.ceil(total / safePageSize) : 0;
  // 防御：调用方传入越界 current（如数据缩减后）时按合法范围收敛
  const safeCurrent = Math.min(Math.max(current, 1), totalPages);

  const sizeClass = size === "sm" ? "min-w-[30px] h-[30px]" : "min-w-[36px] h-[36px]";
  const navButtonClass = (extra: string | false = "") =>
    cx(
      "inline-flex items-center justify-center rounded-lg border bg-surface p-0 text-[14px] font-semibold transition-colors",
      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
      sizeClass,
      extra,
    );
  const idleButtonClass = navButtonClass(
    cx(
      "cursor-pointer border-line-chip text-ink",
      "enabled:hover:border-brand enabled:hover:text-brand",
      "disabled:cursor-not-allowed disabled:opacity-45",
    ),
  );

  if (totalPages === 0) {
    return <nav aria-label="pagination" />;
  }

  const goPrev = () => {
    if (safeCurrent > 1) onChange?.(safeCurrent - 1);
  };
  const goNext = () => {
    if (safeCurrent < totalPages) onChange?.(safeCurrent + 1);
  };

  return (
    <nav aria-label="pagination" className="flex items-center gap-[8px]">
      <button
        type="button"
        className={idleButtonClass}
        aria-label="上一页"
        disabled={disabled || safeCurrent <= 1}
        onClick={goPrev}
      >
        <ChevronLeftIcon />
      </button>

      {buildPageEntries(safeCurrent, totalPages).map((entry, index) => {
        if (entry === "ellipsis") {
          return (
            <span
              key={`ellipsis-${index}`}
              aria-hidden="true"
              className="select-none text-[14px] text-ink-faint"
            >
              …
            </span>
          );
        }
        const isSelected = entry === safeCurrent;
        return (
          <button
            key={`page-${entry}`}
            type="button"
            aria-current={isSelected ? "page" : undefined}
            disabled={disabled}
            onClick={() => {
              if (!isSelected) onChange?.(entry);
            }}
            // 与上一页/下一页同一套禁用态视觉：整组件 disabled 时页码同样变 45% 透明；
            // 非选中页追加 not-allowed 光标，选中页保留 cursor-default（review P1-1）
            className={
              isSelected
                ? navButtonClass(
                    cx("cursor-default border-brand bg-brand text-surface", "disabled:opacity-45"),
                  )
                : idleButtonClass
            }
          >
            {entry}
          </button>
        );
      })}

      <button
        type="button"
        className={idleButtonClass}
        aria-label="下一页"
        disabled={disabled || safeCurrent >= totalPages}
        onClick={goNext}
      >
        <ChevronRightIcon />
      </button>
    </nav>
  );
}
