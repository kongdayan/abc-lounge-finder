import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { List } from "./List";

// vitest 未开 globals，手动注册 RTL 清理，避免跨用例 DOM 累积
afterEach(cleanup);

describe("List", () => {
  it("通过 renderItem 渲染数据项，且传入 (item, index)", () => {
    render(
      <List
        dataSource={["alpha", "beta", "gamma"]}
        renderItem={(item, index) => (
          <span>
            {index}:{item}
          </span>
        )}
      />,
    );
    expect(screen.getByText("0:alpha")).toBeInTheDocument();
    expect(screen.getByText("1:beta")).toBeInTheDocument();
    expect(screen.getByText("2:gamma")).toBeInTheDocument();
  });

  it("根节点 role=list，项 role=listitem，数量与数据一致", () => {
    const { container } = render(<List dataSource={[1, 2]} renderItem={(n) => <span>{n}</span>} />);
    expect(container.querySelector('[role="list"]')).toBeInstanceOf(HTMLElement);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("空数据：默认占位「空」（居中、text-ink-muted）", () => {
    const { container } = render(
      <List dataSource={[]} renderItem={(n: number) => <span>{n}</span>} />,
    );
    const empty = container.querySelector('[data-abc-component="list"]') as HTMLElement;
    expect(empty).toHaveTextContent("空");
    expect(empty).toHaveClass("text-center", "text-ink-muted");
    expect(container.querySelector('[role="list"]')).toBeNull();
  });

  it("空数据：自定义 empty 占位", () => {
    render(
      <List dataSource={[]} renderItem={(n: number) => <span>{n}</span>} empty={<p>暂无结果</p>} />,
    );
    expect(screen.getByText("暂无结果")).toBeInTheDocument();
  });

  it("separator=true：项间分隔线（divide-y divide-line-soft）", () => {
    const { container } = render(
      <List dataSource={[1, 2]} renderItem={(n) => <span>{n}</span>} separator />,
    );
    const root = container.querySelector('[role="list"]') as HTMLElement;
    expect(root).toHaveClass("divide-y", "divide-line-soft");
  });

  it("separator 默认 false：无 divide 类", () => {
    const { container } = render(<List dataSource={[1, 2]} renderItem={(n) => <span>{n}</span>} />);
    const root = container.querySelector('[role="list"]') as HTMLElement;
    expect(root).not.toHaveClass("divide-y");
  });

  it("透传 className", () => {
    const { container } = render(
      <List dataSource={[1]} renderItem={(n) => <span>{n}</span>} className="custom-gap" />,
    );
    expect(container.querySelector('[data-abc-component="list"]')).toHaveClass("custom-gap");
  });

  it("rowKey 提供稳定身份：数据重排后行 DOM 随数据复用而非重建", () => {
    const data = [
      { id: "a", name: "Alpha" },
      { id: "b", name: "Beta" },
    ];
    const { rerender } = render(
      <List
        dataSource={data}
        rowKey={(item) => item.id}
        renderItem={(item) => <span>{item.name}</span>}
      />,
    );
    const rows = screen.getAllByRole("listitem");
    const alphaRow = rows[0];
    const betaRow = rows[1];
    expect(alphaRow).toHaveTextContent("Alpha");
    expect(betaRow).toHaveTextContent("Beta");

    // 重排（[Beta, Alpha]）：keyed 协调应移动 DOM 节点而非按 index 重建
    rerender(
      <List
        dataSource={[...data].reverse()}
        rowKey={(item) => item.id}
        renderItem={(item) => <span>{item.name}</span>}
      />,
    );
    const rowsAfter = screen.getAllByRole("listitem");
    expect(rowsAfter[0]).toHaveTextContent("Beta");
    expect(rowsAfter[1]).toHaveTextContent("Alpha");
    expect(rowsAfter[0]).toBe(betaRow);
    expect(rowsAfter[1]).toBe(alphaRow);
  });

  it("复杂项（嵌套元素）与超长文本完整渲染", () => {
    const long = "一条非常非常非常非常非常非常非常非常非常长的文本".repeat(5);
    render(
      <List
        dataSource={[{ name: long, sub: "辅助信息" }]}
        renderItem={(item) => (
          <div>
            <strong>{item.name}</strong>
            <span>{item.sub}</span>
          </div>
        )}
      />,
    );
    expect(screen.getByText(long)).toHaveTextContent(long);
    expect(screen.getByText("辅助信息")).toBeInTheDocument();
  });
});
