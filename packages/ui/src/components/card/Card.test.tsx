import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Card } from "./Card";

// vitest 未开 globals，手动注册 RTL 清理，避免跨用例 DOM 累积
afterEach(cleanup);

describe("Card", () => {
  it("渲染 children 与 data-abc-component 标记", () => {
    const { container } = render(
      <Card>
        <p>卡片内容</p>
      </Card>,
    );
    expect(screen.getByText("卡片内容")).toBeInTheDocument();
    expect(container.querySelector('[data-abc-component="card"]')).toBeInstanceOf(HTMLElement);
  });

  it("title 与 extra 同行渲染，extra 位于标题之后", () => {
    render(
      <Card title="结果" extra={<button type="button">重试</button>}>
        内容
      </Card>,
    );
    expect(screen.getByText("结果")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "重试" })).toBeInTheDocument();
    // header 行：justify-between 布局类
    const card = document.querySelector('[data-abc-component="card"]') as HTMLElement;
    const header = card.querySelector("header");
    expect(header).toHaveClass("justify-between", "items-center");
  });

  it("默认 bordered：有 border 与 shadow-card", () => {
    const { container } = render(<Card>内容</Card>);
    const card = container.querySelector('[data-abc-component="card"]') as HTMLElement;
    expect(card).toHaveClass("border", "border-line", "shadow-card");
  });

  it("bordered=false：无边框无阴影", () => {
    const { container } = render(<Card bordered={false}>内容</Card>);
    const card = container.querySelector('[data-abc-component="card"]') as HTMLElement;
    expect(card).not.toHaveClass("border", "shadow-card");
  });

  it("size=md（默认）18px 内边距；size=sm 14px 内边距", () => {
    const { container: c1 } = render(<Card>md</Card>);
    expect(c1.querySelector('[data-abc-component="card"]')).toHaveClass("p-[18px]");
    const { container: c2 } = render(<Card size="sm">sm</Card>);
    expect(c2.querySelector('[data-abc-component="card"]')).toHaveClass("p-[14px]");
  });

  it("hoverable：hover 时 border-brand", () => {
    const { container } = render(<Card hoverable>内容</Card>);
    const card = container.querySelector('[data-abc-component="card"]') as HTMLElement;
    expect(card).toHaveClass("hover:border-brand");
  });

  it("透传 className 与其余 HTML 属性", () => {
    const { container } = render(
      <Card className="custom" data-testid="my-card" id="card-1">
        内容
      </Card>,
    );
    const card = container.querySelector('[data-abc-component="card"]') as HTMLElement;
    expect(card).toHaveClass("custom");
    expect(card).toHaveAttribute("id", "card-1");
    expect(screen.getByTestId("my-card")).toBeInTheDocument();
  });

  it("无 title/extra 时不渲染 header 行，内容不加 mt", () => {
    const { container } = render(<Card>纯内容</Card>);
    const card = container.querySelector('[data-abc-component="card"]') as HTMLElement;
    expect(card.querySelector("header")).toBeNull();
    expect(card.firstElementChild).not.toHaveClass("mt-[12px]");
  });

  it("有 title：根为 section 且 aria-labelledby 关联标题；无 title：根为 div 且无 aria-labelledby", () => {
    const { container } = render(<Card title="结果标题">内容</Card>);
    const section = container.querySelector('[data-abc-component="card"]') as HTMLElement;
    expect(section.tagName).toBe("SECTION");
    const labelledBy = section.getAttribute("aria-labelledby");
    expect(labelledBy).toBeTruthy();
    const titleNode = document.getElementById(labelledBy as string);
    expect(titleNode).not.toBeNull();
    expect(titleNode).toHaveTextContent("结果标题");

    const second = render(<Card>纯内容</Card>);
    const card = second.container.querySelector('[data-abc-component="card"]') as HTMLElement;
    expect(card.tagName).toBe("DIV");
    expect(card).not.toHaveAttribute("aria-labelledby");
  });

  it("超长标题文本完整渲染（min-w-0 防溢出）", () => {
    const long = "这是一个非常非常非常非常非常非常非常非常非常长的标题文本";
    render(<Card title={long}>内容</Card>);
    const title = screen.getByText(long);
    expect(title).toHaveTextContent(long);
    expect(title).toHaveClass("min-w-0");
  });
});
