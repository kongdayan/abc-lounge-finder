import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Spin } from "./Spin";

afterEach(cleanup);

function getSpinner(container: HTMLElement) {
  const svg = container.querySelector("svg");
  expect(svg).not.toBeNull();
  return svg as SVGSVGElement;
}

describe("Spin", () => {
  it("renders a standalone spinner with the default md size (24px)", () => {
    const { container } = render(<Spin />);
    const svg = getSpinner(container);
    expect(svg).toHaveAttribute("width", "24");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveClass("animate-spin", "text-brand");
  });

  it.each([
    ["sm", "16"],
    ["md", "24"],
    ["lg", "32"],
  ] as const)("renders size %s as %spx", (size, px) => {
    const { container } = render(<Spin size={size} />);
    expect(getSpinner(container)).toHaveAttribute("width", px);
  });

  it("renders the tip and exposes role=status with aria-live=polite when tip is set", () => {
    const { container } = render(<Spin tip="加载中" />);
    expect(screen.getByText("加载中")).toHaveClass("text-sm", "text-ink-muted");
    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(status).toContainElement(getSpinner(container));
  });

  it("does not expose a live region when no tip is given", () => {
    const { container } = render(<Spin />);
    expect(screen.queryByRole("status")).toBeNull();
    expect(container.firstElementChild).not.toHaveAttribute("aria-live");
  });

  it("wraps children with a translucent overlay and disabled interaction", () => {
    render(
      <Spin tip="加载中">
        <button type="button">内容</button>
      </Spin>,
    );
    expect(screen.getByText("内容")).toBeInTheDocument();
    const childrenLayer = screen.getByText("内容").closest(".pointer-events-none") as HTMLElement;
    expect(childrenLayer).toHaveClass("opacity-60");
    // loading 期间 children 移出 Tab 序/可访问性树（React 19 inert）
    expect(childrenLayer).toHaveAttribute("inert");
    const overlay = screen.getByRole("status");
    expect(overlay).toHaveClass("absolute", "inset-0", "bg-surface/70");
    // 有 tip 公告时 overlay 不 aria-hidden
    expect(overlay).not.toHaveAttribute("aria-hidden");
    // overlay 位于 children 上层并覆盖容器
    const root = overlay.parentElement as HTMLElement;
    expect(root).toHaveClass("relative");
  });

  it("makes children inert and hides the empty overlay from AT when no tip is given", () => {
    const { container } = render(
      <Spin>
        <button type="button">提交</button>
      </Spin>,
    );
    const button = container.querySelector("button") as HTMLButtonElement;
    expect(button.closest("[inert]")).not.toBeNull();
    // 无 tip 时 overlay 纯装饰（spinner svg 已 aria-hidden），不暴露空 live 容器
    const overlay = container.querySelector(".absolute") as HTMLElement;
    expect(overlay).toHaveAttribute("aria-hidden", "true");
    expect(overlay).not.toHaveAttribute("role");
    expect(overlay).not.toHaveAttribute("aria-live");
  });

  it("announces a long tip completely via the status live region", () => {
    const tip = "正在加载长列表数据，请稍候……".repeat(30);
    render(<Spin tip={tip} />);
    expect(screen.getByRole("status")).toHaveTextContent(tip);
  });

  it("renders standalone mode without children layer when children is undefined", () => {
    const { container } = render(<Spin />);
    expect(container.querySelector(".pointer-events-none")).toBeNull();
    expect(container.firstElementChild).not.toHaveClass("relative");
  });

  it("accepts an extra className", () => {
    const { container } = render(<Spin className="w-custom" />);
    expect(container.firstElementChild).toHaveClass("w-custom");
  });
});
