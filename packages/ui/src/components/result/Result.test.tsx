import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Result } from "./Result";

afterEach(cleanup);

function getStatusIcon(container: HTMLElement) {
  const svg = container.querySelector("svg");
  expect(svg).not.toBeNull();
  return svg as SVGSVGElement;
}

describe("Result", () => {
  it("renders title, subTitle and extra", () => {
    render(
      <Result
        status="success"
        title="提交成功"
        subTitle="已为你保存本次搜索条件"
        extra={
          <>
            <button type="button">确定</button>
            <button type="button">返回</button>
          </>
        }
      />,
    );
    const title = screen.getByText("提交成功");
    expect(title).toHaveClass("text-[20px]", "font-bold", "text-ink");

    const subTitle = screen.getByText("已为你保存本次搜索条件");
    expect(subTitle).toHaveClass("text-sm", "text-ink-secondary", "leading-[1.7]");

    const actions = screen.getByText("确定").parentElement as HTMLElement;
    expect(actions).toHaveClass("mt-[18px]", "flex", "justify-center", "gap-[8px]");
    expect(actions).toContainElement(screen.getByText("返回"));
  });

  it("defaults to the info status", () => {
    const { container } = render(<Result title="提示" />);
    expect(getStatusIcon(container)).toHaveClass("text-brand-deep");
    expect(container.firstElementChild).toHaveClass("grid", "justify-items-center", "text-center");
  });

  it.each([
    ["success", "text-brand-deep"],
    ["info", "text-brand-deep"],
    ["warning", "text-ink-secondary"],
    ["error", "text-danger"],
  ] as const)("maps status %s to %s", (status, colorClass) => {
    const { container } = render(<Result status={status} />);
    const svg = getStatusIcon(container);
    expect(svg).toHaveClass(colorClass);
    expect(svg).toHaveAttribute("width", "64");
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });

  it("renders an empty result (icon only) when no title/subTitle/extra", () => {
    const { container } = render(<Result />);
    expect(screen.queryByText(/./s)).toBeNull();
    expect(getStatusIcon(container)).toBeInTheDocument();
  });

  it("renders a very long subTitle completely", () => {
    const subTitle = "当前休息室接待人数已接近上限，预计等待时间较长，请合理安排行程。".repeat(50);
    render(<Result status="info" subTitle={subTitle} />);
    expect(screen.getByText(subTitle)).toBeInTheDocument();
  });

  it("accepts an extra className", () => {
    const { container } = render(<Result className="h-custom" />);
    expect(container.firstElementChild).toHaveClass("h-custom");
  });
});
