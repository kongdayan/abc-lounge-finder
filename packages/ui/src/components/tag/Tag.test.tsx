import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Tag } from "./Tag";

// vitest 未开启 globals，手动注册清理，避免 DOM 跨用例累积
afterEach(() => {
  cleanup();
});

describe("Tag", () => {
  it("renders children with default color styles", () => {
    render(<Tag>北京</Tag>);
    const tag = screen.getByText("北京");
    expect(tag).toHaveClass("rounded-full", "bg-surface", "border-line", "text-ink-secondary");
    expect(tag).toHaveAttribute("data-color", "default");
  });

  it("applies brand color styles", () => {
    render(<Tag color="brand">v1.0</Tag>);
    const tag = screen.getByText("v1.0");
    expect(tag).toHaveClass("bg-brand-soft", "border-brand-line", "text-brand-deep");
    expect(tag).toHaveAttribute("data-color", "brand");
  });

  it("applies danger color styles", () => {
    render(<Tag color="danger">错误</Tag>);
    expect(screen.getByText("错误")).toHaveClass("bg-danger-soft", "border-danger", "text-danger");
  });

  it("does not render a close button by default", () => {
    render(<Tag>plain</Tag>);
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
  });

  it("renders a close button when closable and calls onClose", () => {
    const onClose = vi.fn();
    render(
      <Tag closable onClose={onClose}>
        可关闭
      </Tag>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("stops propagation when the close button is clicked", () => {
    const onParent = vi.fn();
    const onClose = vi.fn();
    render(
      <div onClick={onParent}>
        <Tag closable onClose={onClose}>
          nested
        </Tag>
      </div>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onParent).not.toHaveBeenCalled();
  });

  it("renders an empty pill without crashing when children is empty", () => {
    render(<Tag />);
    const pill = document.querySelector("[data-color='default']");
    expect(pill).not.toBeNull();
  });

  it("passes through title and merges custom className", () => {
    render(
      <Tag className="extra" title="提示">
        x
      </Tag>,
    );
    const tag = screen.getByText("x");
    expect(tag).toHaveClass("extra");
    expect(tag).toHaveAttribute("title", "提示");
  });

  it("exposes the close control as a natively keyboard-operable button with a focus ring", () => {
    const onClose = vi.fn();
    render(
      <Tag closable onClose={onClose}>
        可关闭
      </Tag>,
    );
    const close = screen.getByRole("button", { name: "Close" });
    // 真实 <button>：键盘可达，浏览器会对 Enter/Space 合成 click（HTML 激活行为）。
    // jsdom 未实现该键盘→click 默认动作（需 @testing-library/user-event），
    // 此处以「聚焦 + 激活（click）」验证键盘路径的行为语义。
    expect(close.tagName).toBe("BUTTON");
    expect(close).toHaveAttribute("type", "button");
    close.focus();
    expect(close).toHaveFocus();
    expect(close).toHaveClass(
      "focus-visible:outline-2",
      "focus-visible:outline-offset-2",
      "focus-visible:outline-brand",
    );
    fireEvent.click(close);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("marks the close icon as decorative and supports a custom closeLabel", () => {
    const { rerender } = render(
      <Tag closable closeLabel="关闭">
        可关闭
      </Tag>,
    );
    const close = screen.getByRole("button", { name: "关闭" });
    expect(screen.queryByRole("button", { name: "Close" })).not.toBeInTheDocument();
    expect(close.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    // 默认 closeLabel 仍为 "Close"
    rerender(<Tag closable>可关闭</Tag>);
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });

  it("renders very long content without crashing (nowrap pill keeps close button in DOM)", () => {
    const longText = "超长机场联程中转名称".repeat(20);
    render(<Tag closable>{longText}</Tag>);
    expect(screen.getByText(longText)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
    expect(document.querySelector("[data-color='default']")).not.toBeNull();
  });
});
