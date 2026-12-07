import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Modal } from "./Modal";

// vitest 未开启 globals，需手动注册 RTL 清理，避免测试间 DOM 残留
afterEach(() => {
  cleanup();
});

describe("Modal", () => {
  it("open=false 时不渲染任何内容", () => {
    render(
      <Modal open={false} onClose={() => {}}>
        内容
      </Modal>,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("open 时渲染标题与内容，dialog 语义与 aria-label 正确", () => {
    render(
      <Modal open onClose={() => {}} title="反馈">
        <p>弹窗正文</p>
      </Modal>,
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("aria-label", "反馈");
    expect(screen.getByRole("heading", { name: "反馈" })).toBeInTheDocument();
    expect(screen.getByText("弹窗正文")).toBeInTheDocument();
  });

  it("非字符串标题使用 aria-labelledby 关联标题节点", () => {
    render(
      <Modal open onClose={() => {}} title={<span>自定义标题</span>}>
        内容
      </Modal>,
    );
    const dialog = screen.getByRole("dialog");
    const labelledBy = dialog.getAttribute("aria-labelledby");
    expect(labelledBy).toBeTruthy();
    expect(document.getElementById(labelledBy ?? "")).toHaveTextContent("自定义标题");
  });

  it("无 title 时可用 ariaLabel 提供对话框可访问名称（P1-1）", () => {
    render(
      <Modal open onClose={() => {}} ariaLabel="确认删除">
        <p>正文</p>
      </Modal>,
    );
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-label", "确认删除");
    expect(dialog).not.toHaveAttribute("aria-labelledby");
  });

  it("空白字符串标题视同无标题：不渲染空标题头、不产生空的可访问名称（P2-7）", () => {
    render(
      <Modal open onClose={() => {}} title="   ">
        <p>正文</p>
      </Modal>,
    );
    const dialog = screen.getByRole("dialog");
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(dialog).not.toHaveAttribute("aria-label");
    expect(dialog).not.toHaveAttribute("aria-labelledby");
  });

  it("点击关闭按钮触发 onClose", () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="标题">
        内容
      </Modal>,
    );
    fireEvent.click(screen.getByRole("button", { name: "关闭" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("无 title 时也渲染右上角关闭按钮，点击触发 onClose（P2-3）", () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose}>
        <p>正文</p>
      </Modal>,
    );
    expect(screen.getByRole("button", { name: "关闭" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "关闭" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("按 Esc 触发 onClose", () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="标题">
        内容
      </Modal>,
    );
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("默认点击遮罩关闭；点击对话框本身不关闭", () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="标题">
        内容
      </Modal>,
    );
    const dialog = screen.getByRole("dialog");
    const overlay = dialog.parentElement as HTMLElement;
    fireEvent.mouseDown(overlay);
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.mouseDown(dialog);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("maskClosable=false 时点击遮罩不关闭", () => {
    const onClose = vi.fn();
    render(
      <Modal open onClose={onClose} title="标题" maskClosable={false}>
        内容
      </Modal>,
    );
    const overlay = screen.getByRole("dialog").parentElement as HTMLElement;
    fireEvent.mouseDown(overlay);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("打开后焦点移入对话框，关闭后焦点归还触发元素", () => {
    function Harness({ open }: { open: boolean }) {
      return (
        <div>
          <button type="button" id="trigger">
            打开
          </button>
          <Modal open={open} onClose={() => {}} title="标题">
            <button type="button">内部按钮</button>
          </Modal>
        </div>
      );
    }
    const { rerender } = render(<Harness open={false} />);
    const trigger = document.getElementById("trigger") as HTMLButtonElement;
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    rerender(<Harness open={true} />);
    const dialog = screen.getByRole("dialog");
    expect(dialog.contains(document.activeElement)).toBe(true);

    rerender(<Harness open={false} />);
    expect(document.activeElement).toBe(trigger);
  });

  it("焦点陷阱：Tab 到尾元素回绕到首元素、Shift+Tab 从首元素回绕到尾元素（P1-2）", () => {
    render(
      <Modal open onClose={() => {}} title="标题">
        <button type="button">按钮A</button>
        <button type="button">按钮B</button>
        <button type="button">按钮C</button>
      </Modal>,
    );
    const close = screen.getByRole("button", { name: "关闭" });
    const c = screen.getByRole("button", { name: "按钮C" });

    // DOM 顺序中关闭按钮是首个可聚焦元素
    c.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(close);

    close.focus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(c);
  });

  it("无可聚焦正文（只有关闭按钮）时：打开后焦点进入对话框内部，Tab 被限制在对话框内（P1-2）", () => {
    render(
      <Modal open onClose={() => {}}>
        <p>纯文本正文</p>
      </Modal>,
    );
    const dialog = screen.getByRole("dialog");
    const close = screen.getByRole("button", { name: "关闭" });

    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(close);
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it("提供 footer 时渲染底部操作区", () => {
    render(
      <Modal open onClose={() => {}} title="标题" footer={<button type="button">提交</button>}>
        内容
      </Modal>,
    );
    expect(screen.getByRole("button", { name: "提交" })).toBeInTheDocument();
  });

  it("width：number 按 px、string 原样作为 max-width", () => {
    const { rerender } = render(
      <Modal open onClose={() => {}} title="T" width={480}>
        内容
      </Modal>,
    );
    expect(screen.getByRole("dialog")).toHaveStyle({ maxWidth: "480px" });
    rerender(
      <Modal open onClose={() => {}} title="T" width="30rem">
        内容
      </Modal>,
    );
    expect(screen.getByRole("dialog")).toHaveStyle({ maxWidth: "30rem" });
  });
});
