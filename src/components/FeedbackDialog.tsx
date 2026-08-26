import { useEffect, useRef, useState } from "react";
import { Mail, Send, X } from "lucide-react";
import { FEEDBACK_API, FEEDBACK_EMAIL } from "../lib/constants";
import { useEscape } from "../lib/useEscape";
import { useFocusTrap } from "../lib/useFocusTrap";

type FeedbackDialogProps = {
  open: boolean;
  onClose: () => void;
};

type SubmitState = "idle" | "sending" | "sent" | "failed";

/** 意见反馈弹窗：优先通过站内接口提交（Cloudflare Pages Function），
 *  提交失败时回退到用户邮件客户端。父组件无需 key，打开时内部重置表单。 */
export function FeedbackDialog({ open, onClose }: FeedbackDialogProps) {
  const [content, setContent] = useState("");
  const [contact, setContact] = useState("");
  const [submitState, setSubmitState] = useState<SubmitState>("idle");
  const [prevOpen, setPrevOpen] = useState(open);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dialogRef = useFocusTrap<HTMLDivElement>(open);

  useEscape(open, onClose);

  // 打开时重置表单（渲染期状态调整，避免在 effect 里直接 setState）
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setContent("");
      setContact("");
      setSubmitState("idle");
    }
  }

  useEffect(() => {
    if (open) textareaRef.current?.focus();
  }, [open]);

  if (!open) return null;

  const context = [
    `页面: ${window.location.href}`,
    `浏览器: ${navigator.userAgent}`,
    `时间: ${new Date().toLocaleString("zh-CN")}`,
  ].join("\n");

  const mailtoHref = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(
    `[贵宾厅查询反馈] ${content.trim().slice(0, 30) || "用户反馈"}`,
  )}&body=${encodeURIComponent(
    [
      content.trim(),
      "",
      "———— 自动附带信息 ————",
      contact.trim() ? `联系方式: ${contact.trim()}` : "联系方式: (未提供)",
      context,
    ].join("\n"),
  )}`;

  async function submit() {
    setSubmitState("sending");
    try {
      const response = await fetch(FEEDBACK_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: content.trim(), contact: contact.trim(), context }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setSubmitState("sent");
    } catch {
      setSubmitState("failed");
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        ref={dialogRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="意见反馈"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <h2>
            <Mail aria-hidden="true" size={18} />
            意见反馈
          </h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="关闭反馈窗口">
            <X aria-hidden="true" size={18} />
          </button>
        </div>
        {submitState === "sent" ? (
          <>
            <p className="dialog-note success">已收到你的反馈，感谢帮助改进！</p>
            <div className="modal-actions">
              <button type="button" className="chip-button primary" onClick={onClose}>
                关闭
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="dialog-intro">
              功能建议、问题反馈、贵宾厅信息有误都可以直接提交，无需安装邮件客户端。
            </p>
            <label className="field">
              <span>想反馈什么（必填）</span>
              <textarea
                ref={textareaRef}
                rows={5}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="功能建议、问题反馈、贵宾厅信息有误…"
              />
            </label>
            <label className="field">
              <span>联系方式（选填）</span>
              <input
                value={contact}
                onChange={(event) => setContact(event.target.value)}
                placeholder="邮箱或其他联系方式，方便回复你"
              />
            </label>
            <div className="feedback-context" aria-label="将自动附带的信息">
              <p>将自动附带以下信息，方便定位问题：</p>
              <pre>{context}</pre>
            </div>
            {submitState === "failed" && (
              <p className="dialog-note error">
                自动提交失败，请改用邮件客户端发送：
                <a href={mailtoHref}>点此写邮件</a>（{FEEDBACK_EMAIL}）
              </p>
            )}
            <div className="modal-actions">
              <button type="button" className="chip-button" onClick={onClose}>
                取消
              </button>
              <button
                type="button"
                className="chip-button primary"
                onClick={() => void submit()}
                disabled={!content.trim() || submitState === "sending"}
              >
                <Send aria-hidden="true" size={15} />
                {submitState === "sending" ? "正在提交…" : "提交反馈"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
