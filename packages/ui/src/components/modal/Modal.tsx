import { useEffect, useId, type MouseEvent, type ReactNode } from "react";
import { useEscape } from "../../hooks/useEscape";
import { useFocusTrap } from "../../hooks/useFocusTrap";
import { cx } from "../../lib/cx";

export interface ModalProps {
  /** 是否打开（受控） */
  open: boolean;
  /** 关闭回调（关闭按钮 / Esc / 遮罩点击） */
  onClose: () => void;
  /**
   * 标题；字符串标题（trim 后）用于 aria-label，非字符串标题使用 aria-labelledby。
   * 空白字符串标题视同无标题。
   */
  title?: ReactNode;
  /**
   * 对话框显式可访问名称（透传 aria-label，优先级高于 title 推导的命名）。
   * 无 title 的用法必须提供（或提供 title），否则弹层对读屏没有可访问名称。
   */
  ariaLabel?: string;
  /** 底部操作区；提供时右对齐展示 */
  footer?: ReactNode | null;
  /** 对话框最大宽度：number 按 px，string 原样传入（如 "60%"），默认 560 */
  width?: number | string;
  /** 点击遮罩是否关闭，默认 true */
  maskClosable?: boolean;
  children?: ReactNode;
}

const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/** 关闭图标（内联 svg，stroke 风格） */
function CloseIcon() {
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
    >
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

/**
 * 模态弹窗（对标 antd Modal 的 v1 子集）：
 * 遮罩 + 对话框；Esc 关闭、焦点陷阱与关闭后焦点归还（复用 src/hooks）、
 * maskClosable 时点击遮罩本身关闭。右上角常显关闭按钮（无 title 时也渲染）。
 * 视觉参照现有 .modal-overlay / .modal。
 */
export function Modal({
  open,
  onClose,
  title,
  ariaLabel,
  footer = null,
  width = 560,
  maskClosable = true,
  children,
}: ModalProps) {
  const titleId = useId();
  const trapRef = useFocusTrap<HTMLDivElement>(open);
  useEscape(open, onClose);

  // 空白字符串标题视同无标题（不渲染空标题头，也不让 aria-labelledby 指向空节点）
  const hasTitle =
    title !== undefined && title !== null && !(typeof title === "string" && title.trim() === "");
  const stringTitle = typeof title === "string" && title.trim() !== "" ? title.trim() : undefined;
  const dialogLabel = ariaLabel ?? stringTitle;

  // 兜底焦点：open 且对话框内没有任何可获得焦点的元素时，把焦点移到对话框自身
  //（useFocusTrap 只负责聚焦「可聚焦子元素」；对话框 tabIndex=-1 使其可被 .focus()）。
  useEffect(() => {
    if (!open) return;
    const dialog = trapRef.current;
    if (dialog && !dialog.contains(document.activeElement)) dialog.focus();
  }, [open, trapRef]);

  if (!open) return null;

  function onOverlayMouseDown(event: MouseEvent<HTMLDivElement>) {
    if (!maskClosable) return;
    // 只响应「遮罩本身」的点击，对话框内部点击不关闭
    if (event.target === event.currentTarget) onClose();
  }

  return (
    <div
      className="bg-mask fixed inset-0 z-[100] grid place-items-center p-5"
      onMouseDown={onOverlayMouseDown}
    >
      <div
        ref={trapRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        aria-label={dialogLabel}
        aria-labelledby={dialogLabel ? undefined : hasTitle ? titleId : undefined}
        style={{ maxWidth: typeof width === "number" ? `${width}px` : width }}
        className="bg-surface border-line shadow-modal rounded-modal overflow-auto w-full max-h-[calc(100dvh-40px)] border p-[20px_22px]"
      >
        <div
          className={cx(
            "flex items-center",
            hasTitle
              ? "border-line-soft justify-between gap-[12px] border-b pb-[14px]"
              : "justify-end",
          )}
        >
          {hasTitle ? (
            <h2
              id={dialogLabel ? undefined : titleId}
              className="text-brand-deep text-[20px] font-bold"
            >
              {title}
            </h2>
          ) : null}
          <button
            type="button"
            aria-label="关闭"
            onClick={onClose}
            className={cx(
              "border-line-chip text-ink-secondary hover:border-brand hover:text-brand bg-surface grid h-[34px] w-[34px] shrink-0 cursor-pointer place-items-center rounded-lg border",
              FOCUS_RING,
            )}
          >
            <CloseIcon />
          </button>
        </div>
        {children != null ? <div className="mt-[14px]">{children}</div> : null}
        {footer != null ? (
          <div className="mt-[18px] flex flex-wrap justify-end gap-[8px]">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}
