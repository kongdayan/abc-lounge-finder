import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { Descriptions } from "./Descriptions";

// vitest 未开 globals，手动注册 RTL 清理，避免跨用例 DOM 累积
afterEach(cleanup);

const PlaneIcon = (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
  </svg>
);

describe("Descriptions", () => {
  it("以 dt/dd 渲染 label/value 对", () => {
    const { container } = render(
      <Descriptions
        items={[
          { label: "机场", value: "JFK 纽约" },
          { label: "航站楼", value: "T4" },
        ]}
      />,
    );
    const dts = container.querySelectorAll("dt");
    const dds = container.querySelectorAll("dd");
    expect(dts).toHaveLength(2);
    expect(dds).toHaveLength(2);
    expect(dts[0]).toHaveTextContent("机场");
    expect(dds[0]).toHaveTextContent("JFK 纽约");
    expect(screen.getAllByRole("term")).toHaveLength(2);
    expect(screen.getAllByRole("definition")).toHaveLength(2);
  });

  it("行布局：24px | 84px | 自适应，min-h 44px，gap 8px；icon+label 并入跨前两列的 dt", () => {
    const { container } = render(<Descriptions items={[{ label: "机场", value: "JFK" }]} />);
    const row = container.querySelector("[data-abc-component='descriptions'] > div") as HTMLElement;
    expect(row).toHaveClass(
      "grid",
      "grid-cols-[24px_84px_minmax(0,1fr)]",
      "items-center",
      "gap-[8px]",
      "min-h-[44px]",
    );
    // dl content model 合规：div 内只有 dt/dd；dt 跨前两列并提供 24px/84px 内网格
    expect(row.children).toHaveLength(2);
    const dt = row.querySelector("dt") as HTMLElement;
    expect(dt).toHaveClass("col-span-2", "grid", "grid-cols-[24px_84px]");
    const dd = row.querySelector("dd") as HTMLElement;
    expect(dd).not.toBeNull();
  });

  it("默认 bordered：行底 border-line-soft；bordered=false 时无", () => {
    const { container } = render(<Descriptions items={[{ label: "机场", value: "JFK" }]} />);
    expect(container.querySelector("[data-abc-component='descriptions'] > div")).toHaveClass(
      "border-b",
      "border-line-soft",
    );

    const c2 = render(<Descriptions items={[{ label: "机场", value: "JFK" }]} bordered={false} />);
    expect(c2.container.querySelector("[data-abc-component='descriptions'] > div")).not.toHaveClass(
      "border-b",
    );
  });

  it("column=2：sm 断点双列；column 默认 1 无该类", () => {
    const { container } = render(
      <Descriptions items={[{ label: "机场", value: "JFK" }]} column={2} />,
    );
    expect(container.querySelector("[data-abc-component='descriptions']")).toHaveClass(
      "sm:grid-cols-2",
    );
    const c2 = render(<Descriptions items={[{ label: "机场", value: "JFK" }]} />);
    expect(c2.container.querySelector("[data-abc-component='descriptions']")).not.toHaveClass(
      "sm:grid-cols-2",
    );
  });

  it("icon 槽并入 dt 且装饰性 aria-hidden；无 icon 行仍保留 24px 占位槽", () => {
    const { container } = render(
      <Descriptions
        items={[
          { label: "机场", value: "JFK", icon: PlaneIcon },
          { label: "航站楼", value: "T4" },
        ]}
      />,
    );
    const rows = container.querySelectorAll("[data-abc-component='descriptions'] > div");
    const firstIconSlot = (rows[0].querySelector("dt") as HTMLElement).querySelector(
      "span[aria-hidden='true']",
    ) as HTMLElement;
    expect(firstIconSlot).toHaveAttribute("aria-hidden", "true");
    expect(firstIconSlot).toHaveClass("text-brand");
    expect(firstIconSlot.querySelector("svg")).toBeInstanceOf(SVGSVGElement);
    // 无 icon 行：占位槽仍在（aria-hidden 空 span），且 dt 内同时含 label
    const secondDt = rows[1].querySelector("dt") as HTMLElement;
    const emptySlot = secondDt.querySelector("span[aria-hidden='true']") as HTMLElement;
    expect(emptySlot).toBeInstanceOf(HTMLElement);
    expect(emptySlot.querySelector("svg")).toBeNull();
    expect(secondDt).toHaveTextContent("航站楼");
  });

  it("超长 value 完整渲染（break-words 不截断）", () => {
    const long = "这是一个非常非常非常非常非常非常非常非常非常非常长的值".repeat(3);
    render(<Descriptions items={[{ label: "说明", value: long }]} />);
    expect(screen.getByText(long)).toHaveTextContent(long);
    expect(screen.getByText(long)).toHaveClass("break-words", "min-w-0");
  });

  it("items 为空时不渲染", () => {
    const { container } = render(<Descriptions items={[]} />);
    expect(container.querySelector("[data-abc-component='descriptions']")).toBeNull();
  });

  it("透传 className；value 可为复合节点", () => {
    render(
      <Descriptions
        className="custom"
        items={[
          {
            label: "位置",
            value: (
              <span>
                34.05°N <em>118.24°W</em>
              </span>
            ),
          },
        ]}
      />,
    );
    expect(document.querySelector("[data-abc-component='descriptions']")).toHaveClass("custom");
    expect(screen.getByText("118.24°W")).toBeInTheDocument();
  });
});
