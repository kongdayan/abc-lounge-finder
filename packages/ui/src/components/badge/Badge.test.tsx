import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Badge } from "./Badge";

// vitest 未开启 globals，手动注册清理，避免 DOM 跨用例累积
afterEach(() => {
  cleanup();
});

describe("Badge", () => {
  it("renders the count as a standalone pill", () => {
    render(<Badge count={5} />);
    const pill = screen.getByText("5");
    expect(pill).toHaveClass("bg-brand", "rounded-full");
  });

  it("hides the badge when count is 0 and showZero is not set", () => {
    const { container } = render(<Badge count={0} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows zero when showZero is set", () => {
    render(<Badge count={0} showZero />);
    expect(screen.getByText("0")).toBeInTheDocument();
  });

  it("caps the count with the default overflowCount (99)", () => {
    render(<Badge count={150} />);
    expect(screen.getByText("99+")).toBeInTheDocument();
  });

  it("keeps the exact count when it equals overflowCount", () => {
    render(<Badge count={99} />);
    expect(screen.getByText("99")).toBeInTheDocument();
  });

  it("supports a custom overflowCount", () => {
    render(<Badge count={12} overflowCount={10} />);
    expect(screen.getByText("10+")).toBeInTheDocument();
  });

  it("shows a dot when dot is set and ignores count", () => {
    const { container } = render(<Badge count={7} dot />);
    expect(container.querySelector("span[aria-hidden='true']")).not.toBeNull();
    expect(screen.queryByText("7")).not.toBeInTheDocument();
  });

  it("overlays the badge on the top-right of children", () => {
    render(
      <Badge count={3}>
        <button type="button">收件箱</button>
      </Badge>,
    );
    expect(screen.getByText("收件箱")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("renders only children without a wrapper when the badge is not visible", () => {
    render(
      <Badge count={0}>
        <button type="button">收件箱</button>
      </Badge>,
    );
    const container = document.body;
    expect(container.querySelector("button")).not.toBeNull();
    expect(screen.queryByText("0")).not.toBeInTheDocument();
    // 无徽标时不产生额外的 relative 包裹层
    const child = screen.getByText("收件箱");
    expect(child.parentElement?.className).not.toContain("relative");
  });

  it("renders nothing when there is neither children nor count", () => {
    const { container } = render(<Badge />);
    expect(container).toBeEmptyDOMElement();
  });

  it("caps huge counts at the overflow ceiling", () => {
    render(<Badge count={1_000_000} />);
    expect(screen.getByText("99+")).toBeInTheDocument();
  });

  it("caps huge counts at a custom overflowCount", () => {
    render(<Badge count={1_000_000} overflowCount={999} />);
    expect(screen.getByText("999+")).toBeInTheDocument();
  });

  it("passes title through to the count pill (standalone and overlaid)", () => {
    const { rerender } = render(<Badge count={5} title="5 条未读" />);
    expect(screen.getByText("5")).toHaveAttribute("title", "5 条未读");
    rerender(
      <Badge count={3} title="3 条新消息">
        <button type="button">收件箱</button>
      </Badge>,
    );
    expect(screen.getByText("3")).toHaveAttribute("title", "3 条新消息");
  });

  it("marks the dot as purely decorative when overlaid on children", () => {
    const { container } = render(
      <Badge dot>
        <button type="button">在线</button>
      </Badge>,
    );
    expect(screen.getByRole("button", { name: "在线" })).toBeInTheDocument();
    const dot = container.querySelector("span[aria-hidden='true']");
    expect(dot).not.toBeNull();
    expect(dot).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByText("0")).not.toBeInTheDocument();
  });

  it("overlays a count on very long children without crashing", () => {
    const longChild = "超长信箱列表名称".repeat(30);
    render(
      <Badge count={12}>
        <button type="button">{longChild}</button>
      </Badge>,
    );
    expect(screen.getByText(longChild)).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
  });
});
