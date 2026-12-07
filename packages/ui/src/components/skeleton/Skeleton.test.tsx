import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Skeleton } from "./Skeleton";

afterEach(cleanup);

describe("Skeleton", () => {
  it("renders a title bar and 3 paragraph rows by default with pulse animation", () => {
    const { container } = render(<Skeleton />);
    const root = container.firstElementChild as HTMLElement;
    expect(root).toHaveClass("animate-pulse", "w-fit", "min-w-0");

    const title = root.children[0] as HTMLElement;
    expect(title).toHaveClass("h-[20px]", "w-1/3", "rounded", "bg-line-soft", "mb-[10px]");

    const rows = Array.from(root.children).slice(1);
    expect(rows).toHaveLength(3);
    for (const row of rows) {
      expect(row).toHaveClass("h-[12px]", "rounded", "bg-line-soft");
    }
    // 前一行保留 8px 行距，最后一行 2/3 宽且无行距
    expect(rows[0]).toHaveClass("mb-[8px]");
    expect(rows[2]).toHaveClass("w-2/3");
    expect(rows[2]).not.toHaveClass("mb-[8px]");
  });

  it("hides the title bar when title=false", () => {
    const { container } = render(<Skeleton title={false} />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.children).toHaveLength(3);
    expect(root.children[0]).not.toHaveClass("h-[20px]");
  });

  it("renders a custom number of paragraph rows (rows=2)", () => {
    const { container } = render(<Skeleton paragraph={{ rows: 2 }} />);
    const root = container.firstElementChild as HTMLElement;
    const rows = Array.from(root.children).slice(1);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveClass("mb-[8px]");
    expect(rows[1]).toHaveClass("w-2/3");
  });

  it("renders no paragraph rows when rows=0", () => {
    const { container } = render(<Skeleton paragraph={{ rows: 0 }} />);
    const root = container.firstElementChild as HTMLElement;
    // 仅剩标题条，无任何段落行
    expect(root.children).toHaveLength(1);
    expect(root.children[0]).toHaveClass("h-[20px]");
    expect(
      Array.from(root.children).filter((el) => el.classList.contains("h-[12px]")),
    ).toHaveLength(0);
  });

  it("applies a scalar number width to the last paragraph row only (px via inline style)", () => {
    const { container } = render(<Skeleton paragraph={{ rows: 3, width: 120 }} />);
    const root = container.firstElementChild as HTMLElement;
    const rows = Array.from(root.children).slice(1);
    expect(rows).toHaveLength(3);
    expect(rows[0]).not.toHaveAttribute("style");
    expect(rows[1]).not.toHaveAttribute("style");
    expect(rows[2]).toHaveStyle({ width: "120px" });
    // 显式 width 时末行 w-2/3 收窄不再生效
    expect(rows[2]).not.toHaveClass("w-2/3");
  });

  it("applies a scalar string width to the last row as a CSS length", () => {
    const { container } = render(<Skeleton paragraph={{ rows: 2, width: "70%" }} />);
    const root = container.firstElementChild as HTMLElement;
    const rows = Array.from(root.children).slice(1);
    expect(rows[0]).not.toHaveAttribute("style");
    expect(rows[1]).toHaveStyle({ width: "70%" });
    expect(rows[1]).not.toHaveClass("w-2/3");
  });

  it("applies a single scalar width to a one-row paragraph (index 0 is the last row)", () => {
    const { container } = render(<Skeleton paragraph={{ rows: 1, width: 240 }} />);
    const root = container.firstElementChild as HTMLElement;
    const rows = Array.from(root.children).slice(1);
    expect(rows[0]).toHaveStyle({ width: "240px" });
    expect(rows[0]).not.toHaveClass("w-2/3");
  });

  it("applies an array of widths per paragraph row", () => {
    const { container } = render(<Skeleton paragraph={{ rows: 3, width: ["40%", "60%", 80] }} />);
    const root = container.firstElementChild as HTMLElement;
    const rows = Array.from(root.children).slice(1);
    expect(rows[0]).toHaveStyle({ width: "40%" });
    expect(rows[1]).toHaveStyle({ width: "60%" });
    expect(rows[2]).toHaveStyle({ width: "80px" });
    expect(rows[2]).not.toHaveClass("w-2/3");
  });

  it("falls back to full-width rows beyond an explicit width array (no 2/3 taper)", () => {
    const { container } = render(<Skeleton paragraph={{ rows: 3, width: ["20%"] }} />);
    const root = container.firstElementChild as HTMLElement;
    const rows = Array.from(root.children).slice(1);
    expect(rows[0]).toHaveStyle({ width: "20%" });
    expect(rows[1]).not.toHaveAttribute("style");
    expect(rows[2]).not.toHaveAttribute("style");
    expect(rows[2]).not.toHaveClass("w-2/3");
  });

  it("disables the pulse animation when active=false", () => {
    const { container } = render(<Skeleton active={false} />);
    const root = container.firstElementChild as HTMLElement;
    expect(root).not.toHaveClass("animate-pulse");
  });

  it("accepts an extra className", () => {
    const { container } = render(<Skeleton className="w-custom" />);
    expect(container.firstElementChild).toHaveClass("w-custom");
  });
});
