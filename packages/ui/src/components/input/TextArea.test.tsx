import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Input } from "./index";
import { TextArea } from "./TextArea";

afterEach(cleanup);

describe("TextArea", () => {
  it("defaults to 4 rows and vertical resize", () => {
    render(<TextArea aria-label="留言" />);
    const area = screen.getByRole("textbox");
    expect(area).toHaveAttribute("rows", "4");
    expect(area.className).toContain("resize-y");
  });

  it("honors custom rows and resize=none", () => {
    render(<TextArea aria-label="自定义" rows={2} resize="none" />);
    const area = screen.getByRole("textbox");
    expect(area).toHaveAttribute("rows", "2");
    expect(area.className).toContain("resize-none");
  });

  it("shows a live character counter with maxLength + showCount", () => {
    render(<TextArea aria-label="计数" maxLength={10} showCount />);
    const area = screen.getByRole("textbox");
    expect(screen.getByText("0/10")).toBeInTheDocument();
    fireEvent.change(area, { target: { value: "123" } });
    expect(screen.getByText("3/10")).toBeInTheDocument();
  });

  it("hides the counter without showCount", () => {
    render(<TextArea aria-label="无计数" maxLength={10} />);
    expect(screen.queryByText(/\/10/)).not.toBeInTheDocument();
  });

  it("shows a plain character count when showCount is set without maxLength", () => {
    render(<TextArea aria-label="纯计数" showCount />);
    const area = screen.getByRole("textbox");
    expect(screen.getByText("0")).toBeInTheDocument();
    fireEvent.change(area, { target: { value: "abc" } });
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.queryByText(/\/\d+/)).not.toBeInTheDocument();
  });

  it("supports controlled value", () => {
    const { rerender } = render(<TextArea aria-label="受控" value="ab" maxLength={10} showCount />);
    expect(screen.getByText("2/10")).toBeInTheDocument();
    rerender(<TextArea aria-label="受控" value="abcde" maxLength={10} showCount />);
    expect(screen.getByText("5/10")).toBeInTheDocument();
  });

  it("counts a controlled value that exceeds maxLength", () => {
    render(<TextArea aria-label="超限" value="abcdefghij" maxLength={5} showCount />);
    expect(screen.getByText("10/5")).toBeInTheDocument();
  });

  it("is exposed as the Input.TextArea alias", () => {
    expect(Input.TextArea).toBe(TextArea);
  });
});
