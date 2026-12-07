import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "../../lib/cx";
import { useEscape } from "../../hooks/useEscape";

export interface SelectOption {
  label: ReactNode;
  value: string;
}

export type SelectSize = "sm" | "md" | "lg";

export interface SelectProps {
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  allowClear?: boolean;
  disabled?: boolean;
  size?: SelectSize;
  /** 顶部字段名（参照现有 .select-wrap 的 label 样式） */
  label?: ReactNode;
  className?: string;
  /** 透传到触发器按钮（供 Field 的 label/aria 关联使用） */
  id?: string;
  /** 触发器的可访问名称；未传时自动复用字符串 label */
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean;
}

// padding 完整收进各尺寸档位，避免与基础类 px 冲突（同一属性同一时刻仅一个类生效）
const sizeClasses: Record<SelectSize, string> = {
  sm: "h-[34px] px-[10px] text-[14px]",
  md: "h-[42px] px-[10px] text-[14px]",
  // 大搜索框同款尺寸
  lg: "min-h-[56px] px-[15px] text-[18px]",
};

/** 下拉选择（对标 antd Select）：自绘弹层，非原生 select */
export function Select({
  options,
  value,
  defaultValue,
  onChange,
  placeholder = "全部",
  allowClear,
  disabled,
  size = "md",
  label,
  className,
  id,
  "aria-label": ariaLabel,
  "aria-describedby": ariaDescribedby,
  "aria-invalid": ariaInvalid,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const isControlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState<string | undefined>(defaultValue);
  const current = isControlled ? value : uncontrolledValue;
  const selectedIndex = options.findIndex((option) => option.value === current);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxId = useId();
  const clearShown = Boolean(allowClear) && selected != null && !disabled;

  useEscape(open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  function commit(next: string) {
    if (!isControlled) setUncontrolledValue(next);
    onChange?.(next);
  }

  function openListbox() {
    setOpen(true);
    setActiveIndex(options.length > 0 ? (selectedIndex >= 0 ? selectedIndex : 0) : -1);
  }

  function handleTriggerClick() {
    if (disabled) return;
    if (open) setOpen(false);
    else openListbox();
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    const { key } = event;

    // 关闭态：方向键 / Enter / Space 打开列表（Enter/Space 需 preventDefault 阻止原生 button 激活）
    if (!open) {
      if (key === "ArrowDown" || key === "ArrowUp" || key === "Enter" || key === " ") {
        event.preventDefault();
        openListbox();
      }
      return;
    }

    switch (key) {
      case "ArrowDown":
        event.preventDefault();
        if (options.length > 0) {
          setActiveIndex((index) => (index < options.length - 1 ? index + 1 : options.length - 1));
        }
        break;
      case "ArrowUp":
        event.preventDefault();
        if (options.length > 0) {
          setActiveIndex((index) => (index > 0 ? index - 1 : 0));
        }
        break;
      case "Home":
        event.preventDefault();
        if (options.length > 0) setActiveIndex(0);
        break;
      case "End":
        event.preventDefault();
        if (options.length > 0) setActiveIndex(options.length - 1);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        if (options[activeIndex]) {
          commit(options[activeIndex].value);
          setOpen(false);
        }
        break;
      case "Tab":
        // 焦点移走时关闭面板（默认 Tab 行为继续执行）
        setOpen(false);
        break;
      case "Escape":
        // 由 useEscape 统一监听关闭
        break;
      default:
        break;
    }
  }

  function handleClear() {
    commit("");
    // 清空后按钮消失，焦点还给触发器，避免焦点落到 body
    triggerRef.current?.focus();
  }

  function handleClearKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handleClear();
    }
  }

  return (
    <div className={cx("w-full", className)}>
      {label != null && (
        <span className="mb-[6px] block text-[12px] font-bold text-ink-muted">{label}</span>
      )}
      <div ref={rootRef} className="relative">
        <button
          ref={triggerRef}
          type="button"
          id={id}
          disabled={disabled}
          aria-label={ariaLabel ?? (typeof label === "string" ? label : undefined)}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          aria-activedescendant={
            open && activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined
          }
          aria-describedby={ariaDescribedby}
          aria-invalid={ariaInvalid}
          onClick={handleTriggerClick}
          onKeyDown={handleTriggerKeyDown}
          className={cx(
            "flex w-full cursor-pointer items-center justify-between gap-[8px] rounded-lg border border-line-input bg-surface text-left transition-colors duration-150",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
            sizeClasses[size],
            disabled && "cursor-not-allowed opacity-45",
            open && "border-brand",
          )}
        >
          <span className={cx("min-w-0 truncate", selected ? "text-ink" : "text-ink-faint")}>
            {selected ? selected.label : placeholder}
          </span>
          <span className="flex shrink-0 items-center">
            {clearShown ? (
              // 清空态占用与箭头一致的尾部槽位，避免文本被下方绝对定位的清空按钮遮挡
              <span aria-hidden="true" className="block size-[22px]" />
            ) : (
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
                className={cx(
                  "text-ink-faint transition-transform duration-150",
                  open && "rotate-180",
                )}
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            )}
          </span>
        </button>
        {clearShown && (
          // 清空为触发器同层的独立原生按钮（绝对定位），避免交互内容非法嵌套于 button 内
          <button
            type="button"
            aria-label="清空"
            onClick={handleClear}
            onKeyDown={handleClearKeyDown}
            className="absolute right-[11px] top-1/2 z-10 grid size-[22px] -translate-y-1/2 cursor-pointer place-items-center rounded-full text-ink-faint transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        )}
        {open && (
          <div
            id={listboxId}
            role="listbox"
            aria-label={typeof label === "string" ? label : "选项列表"}
            className="absolute left-0 right-0 top-full z-50 mt-[6px] max-h-[240px] overflow-auto rounded-lg border border-line bg-surface p-[4px] shadow-card"
          >
            {options.map((option, index) => {
              const isSelected = option.value === current;
              const isActive = index === activeIndex;
              return (
                <div
                  key={option.value}
                  id={`${listboxId}-option-${index}`}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => {
                    commit(option.value);
                    setOpen(false);
                  }}
                  className={cx(
                    "cursor-pointer rounded-md px-[10px] py-[8px] text-[14px] transition-colors duration-150 hover:bg-surface-hover",
                    isActive && "bg-surface-hover",
                    isSelected ? "font-bold text-brand" : "text-ink",
                  )}
                >
                  {option.label}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
