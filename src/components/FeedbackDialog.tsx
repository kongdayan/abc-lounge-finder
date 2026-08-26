import { useEffect, useRef, useState } from "react";
import { Mail, Send, X } from "lucide-react";
import { FEEDBACK_EMAIL } from "../lib/constants";
import { useEscape } from "../lib/useEscape";

type FeedbackDialogProps = {
  open: boolean;
  onClose: () => void;
};

/** 意见反馈弹窗：提交后打开用户邮件客户端，反馈直达开发者邮箱。
 *  父组件用 key 重挂载，每次打开都是全新表单状态。 */
export function FeedbackDialog({ open, onClose }: FeedbackDialogProps) {
  const [content, setContent] = useState("");
  const [contact, setContact] = useState("");
  const [sent, setSent] = useState(false);
  const [prevOpen, setPrevOpen] = useState(open);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEscape(open, onClose);

  // 打开时重置表单（渲染期状态调整，避免在 effect 里直接 setState）
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setContent("");
      setContact("");
      setSent(false);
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

  function submit() {
    const body = [
      content.trim(),
      "",
      "———— 自动附带信息 ————",
      contact.trim() ? `联系方式: ${contact.trim()}` : "联系方式: (未提供)",
      context,
    ].join("\n");
    const subject = `[贵宾厅查询反馈] ${content.trim().slice(0, 30) || "用户反馈"}`;
    window.location.href = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(body)}`;
    setSent(true);
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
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
        <p className="dialog-intro">
          反馈将以邮件形式发送到 <strong>{FEEDBACK_EMAIL}</strong>，描述越具体越方便修复。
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
          <p>邮件将自动附带以下信息，方便定位问题：</p>
          <pre>{context}</pre>
        </div>
        {sent && <p className="dialog-note">已调起邮件客户端，点发送即可送达。</p>}
        <div className="modal-actions">
          <button type="button" className="chip-button" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="chip-button primary"
            onClick={submit}
            disabled={!content.trim()}
          >
            <Send aria-hidden="true" size={15} />
            发送邮件
          </button>
        </div>
      </div>
    </div>
  );
}
