import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Input } from "./Input";

afterEach(cleanup);

describe("Input", () => {
  it("renders a textbox and calls onChange on typing", () => {
    const onChange = vi.fn();
    render(<Input aria-label="搜索" placeholder="搜索城市" onChange={onChange} />);
    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("placeholder", "搜索城市");
    fireEvent.change(input, { target: { value: "东京" } });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].target.value).toBe("东京");
  });

  it("renders prefix and suffix nodes", () => {
    render(
      <Input
        aria-label="带前后缀"
        prefix={<span data-testid="prefix">A</span>}
        suffix={<span data-testid="suffix">B</span>}
      />,
    );
    expect(screen.getByTestId("prefix")).toBeInTheDocument();
    expect(screen.getByTestId("suffix")).toBeInTheDocument();
  });

  it("uses the large search-box style for size lg", () => {
    render(<Input aria-label="大" size="lg" />);
    expect(screen.getByRole("textbox").closest("span")!.className).toContain("min-h-[56px]");
  });

  it("supports controlled value", () => {
    const { rerender } = render(<Input aria-label="受控" value="固定" />);
    expect(screen.getByRole("textbox")).toHaveValue("固定");
    rerender(<Input aria-label="受控" value="改" />);
    expect(screen.getByRole("textbox")).toHaveValue("改");
  });

  it("shows a clear button when allowClear and clears + refocuses + fires onChange", () => {
    const onChange = vi.fn();
    render(<Input allowClear aria-label="可清空" defaultValue="abc" onChange={onChange} />);
    const input = screen.getByRole("textbox");
    fireEvent.click(screen.getByRole("button", { name: "清空" }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].target.value).toBe("");
    expect(onChange.mock.calls[0][0].currentTarget).toBe(input);
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    expect(screen.queryByRole("button", { name: "清空" })).not.toBeInTheDocument();
  });

  it("clears a controlled value and reports onChange with an empty value", () => {
    const onChange = vi.fn();
    function Harness() {
      const [value, setValue] = useState("abc");
      return (
        <Input
          allowClear
          aria-label="受控清空"
          value={value}
          onChange={(event) => {
            onChange(event);
            setValue(event.target.value);
          }}
        />
      );
    }
    render(<Harness />);
    const input = screen.getByRole("textbox");
    fireEvent.click(screen.getByRole("button", { name: "清空" }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0].target.value).toBe("");
    expect(onChange.mock.calls[0][0].currentTarget).toBe(input);
    expect(input).toHaveValue("");
    expect(input).toHaveFocus();
    expect(screen.queryByRole("button", { name: "清空" })).not.toBeInTheDocument();
  });

  it("keeps the clear button after typing in uncontrolled mode", () => {
    render(<Input allowClear aria-label="可清空2" />);
    const input = screen.getByRole("textbox");
    expect(screen.queryByRole("button", { name: "清空" })).not.toBeInTheDocument();
    fireEvent.change(input, { target: { value: "x" } });
    fireEvent.click(screen.getByRole("button", { name: "清空" }));
    expect(input).toHaveValue("");
  });

  it("marks error status with danger border", () => {
    render(<Input aria-label="错误" status="error" />);
    expect(screen.getByRole("textbox").closest("span")!.className).toContain("border-danger");
  });

  it("disables the control and hides clear when disabled", () => {
    render(<Input allowClear aria-label="禁用" defaultValue="x" disabled />);
    expect(screen.getByRole("textbox")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "清空" })).not.toBeInTheDocument();
  });
});
