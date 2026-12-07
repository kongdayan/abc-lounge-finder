import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Collapse } from "./Collapse";
import type { CollapseItem } from "./Collapse";

// vitest 未开 globals，手动注册 RTL 清理，避免跨用例 DOM 累积
afterEach(cleanup);

const items: CollapseItem[] = [
  { key: "a", label: "面板 A", content: <p>内容 A</p> },
  { key: "b", label: "面板 B", content: <p>内容 B</p>, extra: <span>扩展 B</span> },
  { key: "c", label: "面板 C", content: <p>内容 C</p> },
];

const labelByKey: Record<string, string> = {
  a: "面板 A",
  b: "面板 B",
  c: "面板 C",
  x: "面板 X",
};

function getPanelButton(key: string) {
  return screen.getByRole("button", { name: new RegExp(labelByKey[key] ?? key) });
}

function getPanelContent(key: string): HTMLElement {
  return document.querySelector(`[id$="content-${key}"]`) as HTMLElement;
}

describe("Collapse", () => {
  it("渲染全部面板标题", () => {
    render(<Collapse items={items} />);
    expect(screen.getByRole("button", { name: /面板 A/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /面板 B/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /面板 C/ })).toBeInTheDocument();
  });

  it("默认全部收起：aria-expanded=false，内容 aria-hidden + 0fr + inert", () => {
    render(<Collapse items={items} />);
    for (const key of ["a", "b", "c"] as const) {
      expect(getPanelButton(key)).toHaveAttribute("aria-expanded", "false");
      const content = getPanelContent(key);
      expect(content).toHaveAttribute("aria-hidden", "true");
      expect(content).toHaveAttribute("inert");
      expect(content).toHaveClass("grid-rows-[0fr]");
    }
  });

  it("点击头部展开对应面板：aria-expanded=true、1fr、内容可见且不再 inert", () => {
    render(<Collapse items={items} />);
    fireEvent.click(getPanelButton("a"));
    expect(getPanelButton("a")).toHaveAttribute("aria-expanded", "true");
    const content = getPanelContent("a");
    expect(content).not.toHaveAttribute("aria-hidden");
    expect(content).not.toHaveAttribute("inert");
    expect(content).toHaveClass("grid-rows-[1fr]");
    expect(within(content).getByText("内容 A")).toBeInTheDocument();
    // 其余面板仍收起
    expect(getPanelButton("b")).toHaveAttribute("aria-expanded", "false");
  });

  it("再次点击已展开面板可收起", () => {
    render(<Collapse items={items} defaultActiveKey={["a"]} />);
    expect(getPanelButton("a")).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(getPanelButton("a"));
    expect(getPanelButton("a")).toHaveAttribute("aria-expanded", "false");
    expect(getPanelContent("a")).toHaveClass("grid-rows-[0fr]");
  });

  it("defaultActiveKey：初始展开指定面板", () => {
    render(<Collapse items={items} defaultActiveKey={["b", "c"]} />);
    expect(getPanelButton("b")).toHaveAttribute("aria-expanded", "true");
    expect(getPanelButton("c")).toHaveAttribute("aria-expanded", "true");
    expect(getPanelButton("a")).toHaveAttribute("aria-expanded", "false");
  });

  it("非受控：可同时展开多个面板", () => {
    render(<Collapse items={items} />);
    fireEvent.click(getPanelButton("a"));
    fireEvent.click(getPanelButton("c"));
    expect(getPanelButton("a")).toHaveAttribute("aria-expanded", "true");
    expect(getPanelButton("c")).toHaveAttribute("aria-expanded", "true");
  });

  it("accordion：后展开的面板会收起先前的面板", () => {
    render(<Collapse items={items} accordion />);
    fireEvent.click(getPanelButton("a"));
    expect(getPanelButton("a")).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(getPanelButton("b"));
    expect(getPanelButton("b")).toHaveAttribute("aria-expanded", "true");
    expect(getPanelButton("a")).toHaveAttribute("aria-expanded", "false");
  });

  it("受控：activeKey 优先于点击；点击只触发 onChange 传下一次 keys", () => {
    const onChange = vi.fn();
    render(<Collapse items={items} activeKey={["a"]} onChange={onChange} />);
    expect(getPanelButton("a")).toHaveAttribute("aria-expanded", "true");
    expect(getPanelButton("b")).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(getPanelButton("b"));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(["a", "b"]);
    // props 未更新前 UI 保持不变
    expect(getPanelButton("b")).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(getPanelButton("a"));
    expect(onChange).toHaveBeenLastCalledWith([]);
  });

  it("受控：父级更新 activeKey 后面板状态跟随", () => {
    const { rerender } = render(<Collapse items={items} activeKey={[]} />);
    expect(getPanelButton("a")).toHaveAttribute("aria-expanded", "false");
    rerender(<Collapse items={items} activeKey={["c"]} />);
    expect(getPanelButton("c")).toHaveAttribute("aria-expanded", "true");
  });

  it("非受控：onChange 与内部状态同步触发", () => {
    const onChange = vi.fn();
    render(<Collapse items={items} defaultActiveKey={["a"]} onChange={onChange} />);
    fireEvent.click(getPanelButton("c"));
    expect(onChange).toHaveBeenCalledWith(["a", "c"]);
    expect(getPanelButton("c")).toHaveAttribute("aria-expanded", "true");
  });

  it("extra 位于 toggle 按钮之外：头部按钮只含 label+chevron，extra 为右侧兄弟节点", () => {
    render(<Collapse items={items} />);
    const extraText = screen.getByText("扩展 B");
    const toggleB = getPanelButton("b");
    expect(toggleB.contains(extraText)).toBe(false);
    // 面板容器内同时存在 toggle button 与 extra（DOM 无 button 嵌套）
    const container = toggleB.closest(".rounded-lg") as HTMLElement;
    expect(container.contains(extraText)).toBe(true);
    expect(container.querySelectorAll("button")).toHaveLength(1);
  });

  it("交互型 extra：点击不触发折叠（不冒泡到 toggle），且不产生 button 嵌套", () => {
    const onExtraClick = vi.fn();
    render(
      <Collapse
        items={[
          {
            key: "x",
            label: "面板 X",
            content: <p>内容 X</p>,
            extra: (
              <button type="button" onClick={onExtraClick}>
                复制
              </button>
            ),
          },
        ]}
        defaultActiveKey={["x"]}
      />,
    );
    const toggle = screen.getByRole("button", { name: /面板 X/ });
    const copy = screen.getByRole("button", { name: "复制" });
    expect(toggle.contains(copy)).toBe(false);
    fireEvent.click(copy);
    expect(onExtraClick).toHaveBeenCalledTimes(1);
    expect(getPanelButton("x")).toHaveAttribute("aria-expanded", "true");
    expect(getPanelContent("x")).not.toHaveAttribute("inert");
  });

  it("a11y：content role=region，aria-controls/aria-labelledby 正确连线", () => {
    render(<Collapse items={items} defaultActiveKey={["a"]} />);
    const button = getPanelButton("a");
    const content = getPanelContent("a");
    expect(content).toHaveRole("region");
    expect(button).toHaveAttribute("aria-controls", content.id);
    expect(content).toHaveAttribute("aria-labelledby", button.id);
  });

  it("焦点环类存在于头部 button；chevron 展开时 rotate-180 + brand 色", () => {
    render(<Collapse items={items} />);
    const button = getPanelButton("a");
    expect(button).toHaveClass(
      "focus-visible:outline-2",
      "focus-visible:outline-offset-2",
      "focus-visible:outline-brand",
    );
    const chevron = () => button.querySelector("svg") as SVGElement;
    expect(chevron()).toHaveClass("text-ink-faint");
    expect(chevron()).not.toHaveClass("rotate-180");
    fireEvent.click(button);
    expect(chevron()).toHaveClass("rotate-180", "text-brand");
  });

  it("showArrow=false 时不渲染内置箭头，头部仍可操作", () => {
    render(
      <Collapse items={[{ key: "x", label: "面板 X", content: "内容 X", showArrow: false }]} />,
    );
    const button = getPanelButton("x");
    expect(button.querySelector("svg")).toBeNull();
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
  });

  it("超长 label 与 content 完整渲染", () => {
    const longLabel = "一个非常非常非常非常非常非常非常非常非常非常长的面板标题";
    const longContent = "内容".repeat(100);
    render(<Collapse items={[{ key: "x", label: longLabel, content: longContent }]} />);
    expect(screen.getByText(longLabel)).toHaveTextContent(longLabel);
    fireEvent.click(screen.getByRole("button", { name: new RegExp("长的面板标题") }));
    const content = getPanelContent("x");
    expect(within(content).getByText(longContent)).toHaveTextContent(longContent);
  });

  it("items 为空时不渲染任何面板", () => {
    const { container } = render(<Collapse items={[]} />);
    expect(container.querySelectorAll("button")).toHaveLength(0);
  });
});
