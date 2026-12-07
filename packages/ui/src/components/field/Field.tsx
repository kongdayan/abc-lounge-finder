import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from "react";
import { cx } from "../../lib/cx";

export interface FieldProps {
  label?: ReactNode;
  /** label 前显示 danger 色 * 号 */
  required?: boolean;
  error?: string | null;
  /** 有 error 时不显示 hint */
  hint?: string;
  /** 表单控件（input/textarea/select 等） */
  children: ReactNode;
  className?: string;
}

/** 表单字段包装（对标 antd Form.Item 轻量版），布局参照现有 .field */
export function Field({ label, required, error, hint, children, className }: FieldProps) {
  const baseId = useId();
  const errorId = `${baseId}-error`;
  const hintId = `${baseId}-hint`;
  const controlId = `${baseId}-control`;
  const showHint = hint != null && !error;
  const generatedDescribedBy =
    [error != null ? errorId : null, showHint ? hintId : null].filter(Boolean).join(" ") ||
    undefined;

  const childElement = isValidElement(children)
    ? (children as ReactElement<Record<string, unknown>>)
    : null;
  // 保留控件自带的 aria-describedby，避免注入时整体覆盖（P2-7）
  const existingDescribedBy = childElement?.props["aria-describedby"];
  const mergedDescribedBy =
    typeof existingDescribedBy === "string" && existingDescribedBy !== ""
      ? [existingDescribedBy, generatedDescribedBy].filter(Boolean).join(" ")
      : generatedDescribedBy;

  const control =
    childElement != null
      ? cloneElement(childElement, {
          // 有 label 时给控件注入稳定 id，供 <label htmlFor> 建立可访问名称关联
          ...(label != null ? { id: controlId } : {}),
          ...(generatedDescribedBy != null ? { "aria-describedby": mergedDescribedBy } : {}),
        })
      : children;

  const labelInner = (
    <>
      {required && (
        <span aria-hidden="true" className="mr-[2px] text-danger">
          *
        </span>
      )}
      {label}
    </>
  );

  return (
    <div className={cx("grid gap-[6px]", className)}>
      {label != null &&
        (childElement != null ? (
          // 可关联到控件时用 <label htmlFor>；children 非元素时降级为纯 span
          <label htmlFor={controlId} className="text-[13px] font-bold text-ink-muted">
            {labelInner}
          </label>
        ) : (
          <span className="text-[13px] font-bold text-ink-muted">{labelInner}</span>
        ))}
      {control}
      {error != null && (
        <span id={errorId} role="alert" className="text-[13px] text-danger">
          {error}
        </span>
      )}
      {showHint && (
        <span id={hintId} className="text-[13px] text-ink-muted">
          {hint}
        </span>
      )}
    </div>
  );
}
