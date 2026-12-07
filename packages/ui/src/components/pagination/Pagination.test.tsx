import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { Pagination } from "./Pagination";

// vitest 未开启 globals：手动注册 RTL 清理，避免跨用例 DOM 泄漏
afterEach(cleanup);

/** 取某页码按钮（按可访问名称） */
function pageButton(page: number) {
  return screen.getByRole("button", { name: String(page) });
}

describe("Pagination", () => {
  it("总页数 ≤7 时渲染全部页码按钮与 nav 语义", () => {
    render(<Pagination current={1} total={50} />);
    expect(screen.getByRole("navigation", { name: "pagination" })).toBeInTheDocument();
    for (let page = 1; page <= 5; page += 1) {
      expect(pageButton(page)).toBeInTheDocument();
    }
    expect(screen.queryByRole("button", { name: "6" })).not.toBeInTheDocument();
  });

  it("当前页带 aria-current=page", () => {
    render(<Pagination current={3} total={50} />);
    expect(pageButton(3)).toHaveAttribute("aria-current", "page");
    expect(pageButton(2)).not.toHaveAttribute("aria-current");
  });

  it("点击页码 / 上一页 / 下一页触发 onChange", () => {
    const onChange = vi.fn();
    render(<Pagination current={3} total={50} onChange={onChange} />);
    fireEvent.click(pageButton(2));
    expect(onChange).toHaveBeenLastCalledWith(2);
    fireEvent.click(screen.getByRole("button", { name: "下一页" }));
    expect(onChange).toHaveBeenLastCalledWith(4);
    fireEvent.click(screen.getByRole("button", { name: "上一页" }));
    expect(onChange).toHaveBeenLastCalledWith(2);
  });

  it("点击当前页不触发 onChange", () => {
    const onChange = vi.fn();
    render(<Pagination current={3} total={50} onChange={onChange} />);
    fireEvent.click(pageButton(3));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("第 1 页禁用上一页、末页禁用下一页", () => {
    const { rerender } = render(<Pagination current={1} total={50} />);
    expect(screen.getByRole("button", { name: "上一页" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "下一页" })).toBeEnabled();
    rerender(<Pagination current={5} total={50} />);
    expect(screen.getByRole("button", { name: "下一页" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "上一页" })).toBeEnabled();
  });

  it("总页数 >7 时显示 1、末页、当前页±1 与省略号", () => {
    // 100 页，当前第 50 页：1 … 49 50 51 … 100
    render(<Pagination current={50} total={1000} />);
    const nav = screen.getByRole("navigation", { name: "pagination" });
    const buttons = within(nav).getAllByRole("button");
    const names = buttons.map((b) => b.textContent);
    expect(names).toContain("49");
    expect(names).toContain("50");
    expect(names).toContain("51");
    expect(names).toContain("100");
    expect(names).not.toContain("52");
    expect(screen.getAllByText("…")).toHaveLength(2);
  });

  it("当前页靠近首/末页时省略号数量收敛", () => {
    const { rerender } = render(<Pagination current={2} total={1000} />);
    // 1 2 3 … 100
    expect(screen.getAllByText("…")).toHaveLength(1);
    expect(pageButton(3)).toBeInTheDocument();
    rerender(<Pagination current={99} total={1000} />);
    // 1 … 98 99 100
    expect(screen.getAllByText("…")).toHaveLength(1);
    expect(pageButton(98)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "2" })).not.toBeInTheDocument();
  });

  it("total 为 0 时不渲染页码按钮", () => {
    const { container } = render(<Pagination current={1} total={0} />);
    expect(container.querySelector("button")).toBeNull();
    expect(screen.getByRole("navigation", { name: "pagination" })).toBeInTheDocument();
  });

  it("越界 current 按末页收敛展示", () => {
    const onChange = vi.fn();
    render(<Pagination current={999} total={50} onChange={onChange} />);
    expect(pageButton(5)).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "下一页" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "上一页" }));
    expect(onChange).toHaveBeenLastCalledWith(4);
  });

  it("disabled 时所有按钮禁用且不触发 onChange", () => {
    const onChange = vi.fn();
    render(<Pagination current={2} total={50} disabled onChange={onChange} />);
    screen.getAllByRole("button").forEach((button) => {
      expect(button).toBeDisabled();
    });
    fireEvent.click(pageButton(3));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("totalPages 恰为 8/9/10 且 current 居中时省略号形态正确（P2-3 行为，review P2-6①）", () => {
    const cases: Array<{ current: number; total: number; buttons: number[]; ellipses: number }> = [
      // 8 页 current=4：左侧单页缺口（第 2 页）补全 → 1 2 3 4 5 … 8
      { current: 4, total: 80, buttons: [1, 2, 3, 4, 5, 8], ellipses: 1 },
      // 9 页 current=5：两侧缺口均 ≥2 → 1 … 4 5 6 … 9
      { current: 5, total: 90, buttons: [1, 4, 5, 6, 9], ellipses: 2 },
      // 10 页 current=6：→ 1 … 5 6 7 … 10
      { current: 6, total: 100, buttons: [1, 5, 6, 7, 10], ellipses: 2 },
    ];
    for (const { current, total, buttons, ellipses } of cases) {
      const { unmount } = render(<Pagination current={current} total={total} />);
      const nav = screen.getByRole("navigation", { name: "pagination" });
      // 上一页/下一页为纯图标按钮（textContent 为空），过滤后剩页码按钮
      const pageNames = within(nav)
        .getAllByRole("button")
        .map((button) => button.textContent?.trim() ?? "")
        .filter((text) => text !== "");
      expect(pageNames.map(Number)).toEqual(buttons);
      expect(screen.getAllByText("…")).toHaveLength(ellipses);
      unmount();
    }
  });

  it("disabled 时页码按钮带统一禁用态视觉（opacity-45；非选中 not-allowed、选中 cursor-default）（P1-1/P2-6③）", () => {
    render(<Pagination current={3} total={50} disabled />);
    const selected = pageButton(3);
    expect(selected.className).toContain("disabled:opacity-45");
    expect(selected.className).toContain("cursor-default");
    const idle = pageButton(2);
    expect(idle.className).toContain("disabled:opacity-45");
    expect(idle.className).toContain("disabled:cursor-not-allowed");
    expect(idle.className).toContain("border-line-chip");
    expect(idle.className).toContain("enabled:hover:border-brand");
  });

  it("size=sm 使用小尺寸，默认 md", () => {
    const { rerender } = render(<Pagination current={1} total={20} size="sm" />);
    const smallButton = screen.getByRole("button", { name: "2" });
    expect(smallButton.className).toContain("h-[30px]");
    rerender(<Pagination current={1} total={20} />);
    expect(screen.getByRole("button", { name: "2" }).className).toContain("h-[36px]");
  });

  it("焦点环与 chip 风格类存在（focus-visible / border / 品牌 hover）", () => {
    render(<Pagination current={1} total={20} />);
    const button = screen.getByRole("button", { name: "2" });
    expect(button.className).toContain("focus-visible:outline-brand");
    expect(button.className).toContain("border-line-chip");
    expect(button.className).toContain("enabled:hover:border-brand");
  });

  it("pageSize 自定义计算总页数", () => {
    render(<Pagination current={1} total={25} pageSize={10} />);
    expect(pageButton(3)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "4" })).not.toBeInTheDocument();
  });
});
