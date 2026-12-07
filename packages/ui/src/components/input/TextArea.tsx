import { useState, type ChangeEvent, type TextareaHTMLAttributes } from "react";
import { cx } from "../../lib/cx";

export type TextAreaResize = "none" | "vertical" | "both";

export interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "rows"> {
  rows?: number;
  /** 右下角字数统计：有 maxLength 时显示 `n/max`，无 maxLength 时显示纯字数（antd 语义） */
  showCount?: boolean;
  resize?: TextAreaResize;
}

const resizeClasses: Record<TextAreaResize, string> = {
  none: "resize-none",
  vertical: "resize-y",
  both: "resize",
};

/** 多行文本（对标 antd Input.TextArea），样式参照现有 .field textarea */
export function TextArea({
  rows = 4,
  maxLength,
  showCount,
  resize = "vertical",
  value,
  defaultValue,
  onChange,
  disabled,
  className,
  ...rest
}: TextAreaProps) {
  const isControlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState<string>(
    defaultValue != null ? String(defaultValue) : "",
  );
  const current = isControlled ? String(value) : uncontrolledValue;
  const showCounter = Boolean(showCount);
  const counterText = maxLength != null ? `${current.length}/${maxLength}` : String(current.length);

  function handleNativeChange(event: ChangeEvent<HTMLTextAreaElement>) {
    if (!isControlled) setUncontrolledValue(event.target.value);
    onChange?.(event);
  }

  return (
    <div className={cx("relative", className)}>
      <textarea
        rows={rows}
        maxLength={maxLength}
        disabled={disabled}
        value={isControlled ? current : undefined}
        defaultValue={isControlled ? undefined : defaultValue}
        onChange={handleNativeChange}
        className={cx(
          "w-full rounded-lg border border-line-input bg-surface p-[10px_12px] text-[14px] leading-[1.6] text-ink outline-none transition-colors duration-150",
          "focus:border-brand focus:shadow-focus",
          showCounter && "pr-[52px]",
          disabled && "cursor-not-allowed opacity-45",
          resizeClasses[resize],
        )}
        {...rest}
      />
      {showCounter && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[8px] right-[10px] text-[12px] text-ink-faint"
        >
          {counterText}
        </span>
      )}
    </div>
  );
}
