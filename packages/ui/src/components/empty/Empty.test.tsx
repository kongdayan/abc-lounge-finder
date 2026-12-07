import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Empty } from "./Empty";

afterEach(cleanup);

describe("Empty", () => {
  it("renders the default description 暂无数据", () => {
    render(<Empty />);
    expect(screen.getByText("暂无数据")).toBeInTheDocument();
  });

  it("renders a custom description", () => {
    render(<Empty description="没有匹配的休息室" />);
    expect(screen.getByText("没有匹配的休息室")).toBeInTheDocument();
  });

  it("renders the default aria-hidden icon when none provided", () => {
    const { container } = render(<Empty />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("width", "48");
  });

  it("renders a custom icon instead of the default", () => {
    const { container } = render(<Empty icon={<img data-testid="custom" alt="" />} />);
    expect(screen.getByTestId("custom")).toBeInTheDocument();
    expect(container.querySelector("svg")).toBeNull();
  });

  it("keeps the .empty-state layout contract (centered grid, min-height 280px, muted text)", () => {
    const { container } = render(<Empty />);
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveClass(
      "grid",
      "place-items-center",
      "gap-[10px]",
      "min-h-[280px]",
      "text-ink-muted",
    );
    const desc = screen.getByText("暂无数据");
    expect(desc.tagName).toBe("P");
    expect(desc).toHaveClass("text-sm");
  });

  it("renders an icon-only empty state when description is falsy (false/null, antd description={false} 语义)", () => {
    const first = render(<Empty description={false} />);
    expect(first.container.querySelector("svg")).not.toBeNull();
    expect(first.container.querySelector("p")).toBeNull();
    expect(first.container.firstElementChild?.children).toHaveLength(1);

    const second = render(<Empty description={null} />);
    expect(second.container.querySelector("svg")).not.toBeNull();
    expect(second.container.querySelector("p")).toBeNull();
  });

  it("renders a very long description completely", () => {
    const long = "当前没有匹配的休息室，请尝试调整机场或出发时间后再试。".repeat(40);
    render(<Empty description={long} />);
    expect(screen.getByText(long)).toBeInTheDocument();
  });

  it("accepts an extra className", () => {
    const { container } = render(<Empty className="h-custom" />);
    expect(container.firstElementChild).toHaveClass("h-custom");
  });
});
