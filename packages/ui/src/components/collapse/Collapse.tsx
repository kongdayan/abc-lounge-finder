import { useId, useState } from "react";
import type { ReactNode } from "react";

import { cx } from "../../lib/cx";

export interface CollapseItem {
  /** 面板唯一标识 */
  key: string;
  /** 头部标题 */
  label: ReactNode;
  /** 展开内容 */
  content: ReactNode;
  /** 头部扩展区（位于 toggle 按钮之外的头部右侧；可为交互型内容） */
  extra?: ReactNode;
  /** 是否显示内置展开箭头，默认 true；外部操作区自带展开按钮时可关闭 */
  showArrow?: boolean;
}

export interface CollapseProps {
  items: readonly CollapseItem[];
  /** 初始展开项（非受控） */
  defaultActiveKey?: readonly string[];
  /** 展开项（受控；传入后以 props 为准，内部状态停用） */
  activeKey?: readonly string[];
  /** 展开项变化回调（受控/非受控均触发，参数为「下一次」的展开 key 列表；antd Collapse onChange 同款命名） */
  onChange?: (keys: string[]) => void;
  /** true 时仅允许一个面板展开（手风琴） */
  accordion?: boolean;
  className?: string;
}

/**
 * Collapse：手风琴面板（antd Collapse 模型）。
 * 展开动画与现有 .card-detail-wrap 同款：grid-rows 0fr → 1fr 平滑过渡。
 */
export function Collapse({
  items,
  defaultActiveKey,
  activeKey,
  onChange,
  accordion = false,
  className,
}: CollapseProps) {
  const [internalKeys, setInternalKeys] = useState<readonly string[]>(defaultActiveKey ?? []);
  const controlled = activeKey !== undefined;
  const activeKeys = controlled ? (activeKey as readonly string[]) : internalKeys;
  const baseId = useId();

  const toggle = (key: string) => {
    const next = activeKeys.includes(key)
      ? activeKeys.filter((k) => k !== key)
      : accordion
        ? [key]
        : [...activeKeys, key];
    if (!controlled) setInternalKeys(next);
    onChange?.(next);
  };

  return (
    <div data-abc-component="collapse" className={cx("grid gap-[8px]", className)}>
      {items.map((item) => {
        const open = activeKeys.includes(item.key);
        const headerId = `${baseId}-header-${item.key}`;
        const contentId = `${baseId}-content-${item.key}`;
        return (
          <div key={item.key} className="rounded-lg border border-line-soft bg-surface">
            {/** 头部为 flex 行：仅 label+chevron 作为可点击 toggle button；extra 作为按钮外的兄弟节点，
             *  避免交互型 extra 造成 button 嵌套/点击冒泡误触折叠（review P1-1） */}
            <div className="flex items-center">
              <button
                type="button"
                id={headerId}
                aria-expanded={open}
                aria-controls={contentId}
                onClick={() => toggle(item.key)}
                className={cx(
                  "flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-[12px] rounded-[7px] bg-transparent p-[10px_14px] text-left",
                  "transition-colors duration-200 hover:bg-surface-hover",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                )}
              >
                <span className="min-w-0 text-[15px] font-semibold text-ink">{item.label}</span>
                {item.showArrow !== false && <Chevron open={open} />}
              </button>
              {item.extra != null && (
                <div className="flex shrink-0 items-center gap-[8px] pr-[14px]">{item.extra}</div>
              )}
            </div>
            <div
              id={contentId}
              role="region"
              aria-labelledby={headerId}
              aria-hidden={open ? undefined : true}
              inert={!open}
              className={cx(
                "grid transition-[grid-template-rows] duration-200 ease-out",
                open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
              )}
            >
              <div className="min-h-0 overflow-hidden">
                <div className="border-t border-dashed border-line-soft px-[14px] pb-[12px] pt-[10px] text-[15px] leading-[1.65] text-ink-secondary">
                  {item.content}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cx(
        "size-[18px] transition-transform duration-200",
        open ? "rotate-180 text-brand" : "text-ink-faint",
      )}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
