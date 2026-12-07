import { useState } from "react";
import { Mail, Send } from "lucide-react";
import { Button, Field, Input, Modal, Result, TextArea } from "@abc-lounge/ui";
import { FEEDBACK_API, FEEDBACK_EMAIL } from "../lib/constants";

type FeedbackDialogProps = {
  open: boolean;
  onClose: () => void;
};

type SubmitState = "idle" | "sending" | "sent" | "failed";

/** 意见反馈弹窗（已切换为 @abc-lounge/ui 的 Modal/Field/TextArea/Input/Button/Result）：
 *  优先通过站内接口提交（Cloudflare Pages Function），失败时回退到用户邮件客户端。
 *  父组件无需 key，打开时内部重置表单；Esc/遮罩/关闭按钮由 Modal 提供。 */
export function FeedbackDialog({ open, onClose }: FeedbackDialogProps) {
  const [content, setContent] = useState("");
  const [contact, setContact] = useState("");
  const [submitState, setSubmitState] = useState<SubmitState>("idle");
  const [prevOpen, setPrevOpen] = useState(open);

  // 打开时重置表单（渲染期状态调整，避免在 effect 里直接 setState）
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setContent("");
      setContact("");
      setSubmitState("idle");
    }
  }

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
    <Modal
      open
      onClose={onClose}
      title={
        <span className="inline-flex items-center gap-2">
          <Mail aria-hidden="true" size={18} />
          意见反馈
        </span>
      }
      footer={
        submitState === "sent" ? undefined : (
          <>
            <Button onClick={onClose}>取消</Button>
            <Button
              type="primary"
              icon={<Send aria-hidden="true" size={15} />}
              onClick={() => void submit()}
              disabled={!content.trim() || submitState === "sending"}
              loading={submitState === "sending"}
            >
              {submitState === "sending" ? "正在提交…" : "提交反馈"}
            </Button>
          </>
        )
      }
    >
      {submitState === "sent" ? (
        <Result
          status="success"
          title="已收到你的反馈"
          subTitle="感谢帮助改进！我们会尽快查看并处理。"
          extra={
            <Button type="primary" onClick={onClose}>
              关闭
            </Button>
          }
        />
      ) : (
        <>
          <p className="dialog-intro">
            功能建议、问题反馈、贵宾厅信息有误都可以直接提交，无需安装邮件客户端。
          </p>
          <Field className="mt-[14px]" label="想反馈什么（必填）">
            <TextArea
              rows={5}
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="功能建议、问题反馈、贵宾厅信息有误…"
            />
          </Field>
          <Field
            className="mt-[14px]"
            label="联系方式（选填）"
            hint="邮箱或其他联系方式，方便回复你"
          >
            <Input
              value={contact}
              onChange={(event) => setContact(event.target.value)}
              placeholder="邮箱或其他联系方式，方便回复你"
            />
          </Field>
          <div className="feedback-context" aria-label="将自动附带的信息">
            <p>将自动附带以下信息，方便定位问题：</p>
            <pre>{context}</pre>
          </div>
          {submitState === "failed" && (
            <p className="dialog-note error">
              改用邮件客户端发送：
              <a href={mailtoHref}>点此写邮件</a>（{FEEDBACK_EMAIL}）
            </p>
          )}
        </>
      )}
    </Modal>
  );
}
