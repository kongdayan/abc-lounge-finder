import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button } from "./Button";

// vitest 未开启 globals，手动注册清理，避免 DOM 跨用例累积
afterEach(() => {
  cleanup();
});

describe("Button", () => {
  it("renders children as a native button (default htmlType is button)", () => {
    render(<Button>提交</Button>);
    const button = screen.getByRole("button", { name: "提交" });
    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute("type", "button");
  });

  it("applies default type styles by default", () => {
    render(<Button>Go</Button>);
    const button = screen.getByRole("button");
    expect(button).toHaveClass("bg-surface", "border-line-chip", "text-ink");
    expect(button).toHaveAttribute("data-type", "default");
    expect(button).toHaveAttribute("data-size", "md");
  });

  it("applies primary styles", () => {
    render(<Button type="primary">Go</Button>);
    const button = screen.getByRole("button");
    expect(button).toHaveClass("bg-brand", "text-surface", "border-brand");
    expect(button).toHaveAttribute("data-type", "primary");
  });

  it("applies text styles", () => {
    render(<Button type="text">Go</Button>);
    const button = screen.getByRole("button");
    expect(button).toHaveClass("bg-transparent", "border-transparent", "text-brand");
  });

  it("renders sizes with matching classes", () => {
    const { rerender } = render(<Button size="sm">S</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("data-size", "sm");
    expect(screen.getByRole("button")).toHaveClass("px-2.5", "text-[13px]");
    rerender(<Button size="lg">S</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("data-size", "lg");
    expect(screen.getByRole("button")).toHaveClass("px-4", "text-[15px]");
  });

  it("calls onClick when enabled", () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Go</Button>);
    fireEvent.click(screen.getByRole("button"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("does not call onClick when disabled", () => {
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Go
      </Button>,
    );
    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("shows a spinner, sets aria-busy and blocks clicks while loading", () => {
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Go
      </Button>,
    );
    const button = screen.getByRole("button");
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
    const spinner = button.querySelector("svg.animate-spin");
    expect(spinner).not.toBeNull();
    // 装饰性 spinner 对读屏隐藏；loading 光标与 disabled 区分
    expect(spinner).toHaveAttribute("aria-hidden", "true");
    expect(button).toHaveClass("cursor-progress");
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("hides the icon while loading", () => {
    const icon = <span aria-hidden="true">icon</span>;
    const { rerender } = render(<Button icon={icon}>Go</Button>);
    expect(screen.getByText("icon")).toBeInTheDocument();
    rerender(
      <Button icon={icon} loading>
        Go
      </Button>,
    );
    expect(screen.queryByText("icon")).not.toBeInTheDocument();
  });

  it("adds w-full and centers content when block", () => {
    render(<Button block>Go</Button>);
    const button = screen.getByRole("button");
    expect(button).toHaveClass("w-full");
    expect(button).toHaveClass("justify-center");
  });

  it("merges custom className and passes through native attributes", () => {
    render(
      <Button aria-label="Action" className="extra" title="hint">
        Go
      </Button>,
    );
    const button = screen.getByRole("button", { name: "Action" });
    expect(button).toHaveClass("extra");
    expect(button).toHaveAttribute("title", "hint");
  });

  it("renders the native submit type via htmlType", () => {
    render(<Button htmlType="submit">Save</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("type", "submit");
  });

  it("omits aria-busy when not loading", () => {
    render(<Button>Go</Button>);
    expect(screen.getByRole("button")).not.toHaveAttribute("aria-busy");
  });

  it("forces aria-busy true while loading and keeps a consumer value otherwise", () => {
    const { rerender } = render(
      <Button loading aria-busy="false">
        Go
      </Button>,
    );
    expect(screen.getByRole("button")).toHaveAttribute("aria-busy", "true");
    rerender(<Button aria-busy="false">Go</Button>);
    expect(screen.getByRole("button")).toHaveAttribute("aria-busy", "false");
  });

  it("keeps a keyboard focus ring on focusable buttons", () => {
    render(<Button>Go</Button>);
    expect(screen.getByRole("button")).toHaveClass(
      "focus-visible:outline-2",
      "focus-visible:outline-offset-2",
      "focus-visible:outline-brand",
    );
  });

  it("differentiates loading (progress) from disabled (not-allowed) cursors", () => {
    const { rerender } = render(<Button loading>Go</Button>);
    expect(screen.getByRole("button")).toHaveClass("cursor-progress");
    rerender(<Button disabled>Go</Button>);
    expect(screen.getByRole("button")).toHaveClass("cursor-not-allowed", "disabled:opacity-45");
    rerender(<Button>Go</Button>);
    expect(screen.getByRole("button")).toHaveClass("cursor-pointer");
  });

  it("renders a very long label without crashing", () => {
    const longLabel = "超长按钮操作文案".repeat(20);
    render(<Button>{longLabel}</Button>);
    expect(screen.getByRole("button", { name: longLabel })).toBeInTheDocument();
  });

  it("renders with only an icon (no children)", () => {
    render(<Button aria-label="Close" icon={<span aria-hidden="true">x</span>} />);
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });
});
