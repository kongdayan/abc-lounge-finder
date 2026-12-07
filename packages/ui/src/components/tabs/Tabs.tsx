import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "../../lib/cx";

export type TabsSize = "sm" | "md";

export interface TabItem {
  key: string;
  label: ReactNode;
  disabled?: boolean;
  /** 激活时渲染在内容区 */
  children?: ReactNode;
}

export interface TabsProps {
  items: TabItem[];
  /** 受控激活项（传入后由调用方维护状态） */
  activeKey?: string;
  onChange?: (key: string) => void;
  /** 非受控初始激活项；缺省为第一个未禁用项 */
  defaultActiveKey?: string;
  /** 尺寸，默认 "md" */
  size?: TabsSize;
}

export function Tabs({ items, activeKey, onChange, defaultActiveKey, size = "md" }: TabsProps) {
  const baseId = useId();
  const isControlled = activeKey !== undefined;
  const [internalKey, setInternalKey] = useState<string>(
    () => defaultActiveKey ?? items.find((item) => !item.disabled)?.key ?? "",
  );
  const selectedKey = isControlled ? activeKey : internalKey;

  const select = (key: string) => {
    if (key === selectedKey) return;
    if (!isControlled) setInternalKey(key);
    onChange?.(key);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const direction = event.key === "ArrowRight" ? 1 : -1;
    const enabledKeys = items.filter((item) => !item.disabled).map((item) => item.key);
    if (enabledKeys.length === 0) return;
    const currentIndex = enabledKeys.indexOf(selectedKey);
    const nextIndex =
      currentIndex === -1
        ? 0
        : (currentIndex + direction + enabledKeys.length) % enabledKeys.length;
    const nextKey = enabledKeys[nextIndex];
    // 通过 DOM 属性查找下一个 tab 并移动焦点（避免 CSS 选择器转义问题）
    const tablist = event.currentTarget.closest('[role="tablist"]');
    const nextButton = tablist
      ? Array.from(tablist.querySelectorAll<HTMLButtonElement>('[role="tab"]')).find(
          (button) => button.dataset.tabKey === nextKey,
        )
      : undefined;
    nextButton?.focus();
    select(nextKey);
  };

  const activeItem = items.find((item) => item.key === selectedKey);
  const tabClass = (selected: boolean, disabled: boolean) =>
    cx(
      // 基础类用 enabled: 变体而非裸 cursor-pointer：避免与禁用分支 cursor-not-allowed 同特异性竞争，
      // 保证禁用 tab 的光标行为确定（review P2-2），与 Pagination 的 enabled:/disabled: 写法一致
      "relative enabled:cursor-pointer border-0 bg-transparent p-0 text-left transition-colors",
      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
      size === "sm"
        ? "pb-[8px] pt-[4px] text-[14px] font-semibold"
        : "pb-[10px] pt-[4px] text-[15px] font-semibold",
      disabled
        ? "cursor-not-allowed text-ink-faint"
        : selected
          ? "text-brand-deep"
          : cx("text-ink-secondary", "enabled:hover:text-brand"),
    );

  return (
    <div className="min-w-0">
      <div
        role="tablist"
        aria-orientation="horizontal"
        className="flex items-end gap-[24px] border-b border-line"
      >
        {items.map((item) => {
          const selected = item.key === selectedKey;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              id={`${baseId}-tab-${item.key}`}
              aria-selected={selected}
              aria-controls={selected ? `${baseId}-panel` : undefined}
              data-tab-key={item.key}
              disabled={item.disabled}
              onClick={() => select(item.key)}
              onKeyDown={handleKeyDown}
              className={tabClass(selected, Boolean(item.disabled))}
            >
              {item.label}
              {selected && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-[-1px] left-0 right-0 h-[2px] rounded-full bg-brand"
                />
              )}
            </button>
          );
        })}
      </div>
      {activeItem?.children != null && (
        <div
          role="tabpanel"
          id={`${baseId}-panel`}
          aria-labelledby={`${baseId}-tab-${activeItem.key}`}
          className="mt-[14px]"
        >
          {activeItem.children}
        </div>
      )}
    </div>
  );
}
