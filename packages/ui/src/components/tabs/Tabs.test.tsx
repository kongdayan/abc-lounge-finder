import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Tabs, type TabItem } from "./Tabs";

// vitest 未开启 globals：手动注册 RTL 清理，避免跨用例 DOM 泄漏
afterEach(cleanup);

const baseItems: TabItem[] = [
  { key: "a", label: "概览", children: <p>概览内容</p> },
  { key: "b", label: "详情", children: <p>详情内容</p> },
  { key: "c", label: "日志", children: <p>日志内容</p> },
];

function tabButton(name: string) {
  return screen.getByRole("tab", { name });
}

describe("Tabs", () => {
  it("渲染 tablist 与全部 tab，默认激活第一个未禁用项", () => {
    render(<Tabs items={baseItems} />);
    expect(screen.getByRole("tablist")).toBeInTheDocument();
    expect(screen.getAllByRole("tab")).toHaveLength(3);
    expect(tabButton("概览")).toHaveAttribute("aria-selected", "true");
    expect(tabButton("详情")).toHaveAttribute("aria-selected", "false");
  });

  it("首项禁用时默认激活下一个未禁用项", () => {
    render(
      <Tabs
        items={[
          { key: "a", label: "概览", disabled: true },
          { key: "b", label: "详情", children: <p>详情内容</p> },
        ]}
      />,
    );
    expect(tabButton("详情")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("详情内容");
  });

  it("defaultActiveKey 指定初始激活项", () => {
    render(<Tabs items={baseItems} defaultActiveKey="c" />);
    expect(tabButton("日志")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("日志内容");
  });

  it("点击 tab：非受控切换内容并触发 onChange", () => {
    const onChange = vi.fn();
    render(<Tabs items={baseItems} onChange={onChange} />);
    expect(screen.getByRole("tabpanel")).toHaveTextContent("概览内容");
    fireEvent.click(tabButton("详情"));
    expect(onChange).toHaveBeenLastCalledWith("b");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("详情内容");
    expect(screen.queryByText("概览内容")).not.toBeInTheDocument();
  });

  it("点击已激活的 tab 不触发 onChange", () => {
    const onChange = vi.fn();
    render(<Tabs items={baseItems} onChange={onChange} />);
    fireEvent.click(tabButton("概览"));
    expect(onChange).not.toHaveBeenCalled();
  });

  it("受控模式：activeKey 不变时点击不改变选中态，但触发 onChange", () => {
    const onChange = vi.fn();
    const { rerender } = render(<Tabs items={baseItems} activeKey="a" onChange={onChange} />);
    fireEvent.click(tabButton("详情"));
    expect(onChange).toHaveBeenLastCalledWith("b");
    expect(tabButton("概览")).toHaveAttribute("aria-selected", "true");
    // 调用方更新 activeKey 后才切换
    rerender(<Tabs items={baseItems} activeKey="b" onChange={onChange} />);
    expect(tabButton("详情")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("详情内容");
  });

  it("禁用 tab 不可点击且无激活下划线，禁用态光标类确定（P2-2）", () => {
    const onChange = vi.fn();
    render(
      <Tabs
        items={[
          { key: "a", label: "概览", children: <p>概览内容</p> },
          { key: "b", label: "详情", disabled: true },
        ]}
        onChange={onChange}
      />,
    );
    const disabledTab = tabButton("详情");
    expect(disabledTab).toBeDisabled();
    expect(disabledTab.className).toContain("text-ink-faint");
    // 基础类用 enabled: 变体：仅 enabled 状态应用 pointer，禁用 tab 恒为 not-allowed（review P2-2）
    expect(disabledTab.className).toContain("cursor-not-allowed");
    expect(tabButton("概览").className).toContain("enabled:cursor-pointer");
    fireEvent.click(disabledTab);
    expect(onChange).not.toHaveBeenCalled();
    expect(tabButton("概览")).toHaveAttribute("aria-selected", "true");
  });

  it("方向键在可用 tab 间循环切换并移动焦点（跳过禁用项）", () => {
    const onChange = vi.fn();
    render(
      <Tabs
        items={[
          { key: "a", label: "概览", children: <p>概览内容</p> },
          { key: "b", label: "详情", disabled: true },
          { key: "c", label: "日志", children: <p>日志内容</p> },
        ]}
        onChange={onChange}
      />,
    );
    const first = tabButton("概览");
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowRight" });
    // 跳过禁用的 b，选中 c 并聚焦
    expect(onChange).toHaveBeenLastCalledWith("c");
    expect(tabButton("日志")).toHaveAttribute("aria-selected", "true");
    expect(tabButton("日志")).toHaveFocus();
    // 从 c 再按右箭头回到 a（循环）
    fireEvent.keyDown(tabButton("日志"), { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith("a");
    expect(tabButton("概览")).toHaveFocus();
    // 左箭头反向
    fireEvent.keyDown(tabButton("概览"), { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith("c");
  });

  it("激活项无 children 时不渲染内容区", () => {
    render(<Tabs items={[{ key: "a", label: "概览" }]} />);
    expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument();
  });

  it("items 为空时渲染空 tablist 且不崩溃", () => {
    render(<Tabs items={[]} />);
    expect(screen.getByRole("tablist")).toBeInTheDocument();
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
    expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument();
  });

  it('受控 activeKey="" 时无选中项与内容区，点击触发 onChange 但不切换选中态（P2-6②）', () => {
    const onChange = vi.fn();
    const { rerender } = render(<Tabs items={baseItems} activeKey="" onChange={onChange} />);
    expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument();
    screen.getAllByRole("tab").forEach((tab) => {
      expect(tab).toHaveAttribute("aria-selected", "false");
    });
    fireEvent.click(tabButton("详情"));
    expect(onChange).toHaveBeenLastCalledWith("b");
    // 受控且 activeKey 仍为 ""：不切换
    expect(tabButton("详情")).toHaveAttribute("aria-selected", "false");
    expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument();
    // 调用方更新 activeKey 后才生效
    rerender(<Tabs items={baseItems} activeKey="b" onChange={onChange} />);
    expect(tabButton("详情")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("详情内容");
  });

  it("tabpanel 与激活 tab 通过 aria-labelledby 关联", () => {
    render(<Tabs items={baseItems} />);
    const panel = screen.getByRole("tabpanel");
    const activeTab = tabButton("概览");
    expect(panel).toHaveAttribute("aria-labelledby", activeTab.id);
    expect(activeTab).toHaveAttribute("aria-controls", panel.id);
  });

  it("size=sm 使用小字号/内边距，默认 md 有品牌下划线", () => {
    const { rerender } = render(<Tabs items={baseItems} size="sm" />);
    expect(tabButton("概览").className).toContain("pb-[8px]");
    expect(tabButton("概览").className).toContain("text-[14px]");
    rerender(<Tabs items={baseItems} />);
    const active = tabButton("概览");
    expect(active.className).toContain("pb-[10px]");
    expect(active.className).toContain("text-[15px]");
    // 激活下划线为品牌色 2px
    const underline = active.querySelector("span");
    expect(underline).toHaveAttribute("aria-hidden", "true");
    expect(underline?.className).toContain("bg-brand");
    expect(underline?.className).toContain("h-[2px]");
  });

  it("焦点环类存在", () => {
    render(<Tabs items={baseItems} />);
    expect(tabButton("概览").className).toContain("focus-visible:outline-brand");
  });
});
