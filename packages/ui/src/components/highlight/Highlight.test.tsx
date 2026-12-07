import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Highlight } from "./Highlight";

afterEach(cleanup);

function renderValue(value: string, query: string) {
  const utils = render(<Highlight value={value} query={query} />);
  const marks = Array.from(utils.container.querySelectorAll("mark"));
  return { utils, marks, markTexts: marks.map((m) => m.textContent ?? "") };
}

describe("Highlight", () => {
  it("renders the value unchanged when there is no match", () => {
    const { utils } = renderValue("JFK lounge guide", "sfo");
    expect(utils.container.textContent).toBe("JFK lounge guide");
  });

  it("highlights a single match", () => {
    const { markTexts } = renderValue("Best JFK lounge", "jfk");
    // 匹配片段保留原文大小写
    expect(markTexts).toEqual(["JFK"]);
  });

  it("highlights multiple matches", () => {
    const { marks, markTexts } = renderValue("sfo to jfk to sfo", "sfo");
    expect(markTexts).toEqual(["sfo", "sfo"]);
    expect(marks).toHaveLength(2);
  });

  it("matches case-insensitively but preserves the original casing in output", () => {
    const { utils, markTexts } = renderValue("Best JFK lounge", "JFK");
    expect(markTexts).toEqual(["JFK"]);
    expect(utils.container.textContent).toBe("Best JFK lounge");
  });

  it("trims the query and does not highlight when it is empty/whitespace", () => {
    expect(renderValue("abc", "").marks).toHaveLength(0);
    expect(renderValue("abc", "   ").marks).toHaveLength(0);
  });

  it("renders the value as-is when the value is empty", () => {
    const { utils } = renderValue("", "abc");
    expect(utils.container.textContent).toBe("");
  });

  it("is immune to regex special characters in the query", () => {
    const { utils, markTexts } = renderValue("price: a.c and c++ end", ".");
    expect(markTexts).toEqual(["."]);
    expect(utils.container.textContent).toBe("price: a.c and c++ end");

    const plus = renderValue("c++ is fun", "c++");
    expect(plus.markTexts).toEqual(["c++"]);
  });

  it("handles a long value with many matches while preserving the full text", () => {
    const value = Array.from({ length: 30 }, (_, i) => (i % 3 === 0 ? "sfo" : `term${i}`)).join(
      " ",
    );
    const { utils, marks } = renderValue(value, "sfo");
    // i = 0, 3, …, 27 → 10 处匹配
    expect(marks).toHaveLength(10);
    expect(utils.container.textContent).toBe(value);
  });

  it("applies the design-token mark styling (bg-mark, 4px radius, 2px padding, inherited color)", () => {
    const { marks } = renderValue("hello jfk world", "jfk");
    for (const mark of marks) {
      expect(mark).toHaveClass("bg-mark", "rounded-[4px]", "px-[2px]", "text-inherit");
    }
  });
});
