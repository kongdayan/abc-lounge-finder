import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Select } from "./Select";

afterEach(cleanup);

const options = [
  { label: "北京", value: "BJ" },
  { label: "上海", value: "SH" },
];

describe("Select", () => {
  it("shows the default placeholder 全部", () => {
    render(<Select options={options} />);
    expect(screen.getByText("全部")).toBeInTheDocument();
  });

  it("opens a listbox, selects an option, calls onChange and closes", () => {
    const onChange = vi.fn();
    render(<Select options={options} onChange={onChange} />);
    const trigger = screen.getByRole("button");
    expect(trigger).toHaveAttribute("aria-haspopup", "listbox");
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("option", { name: "上海" }));
    expect(onChange).toHaveBeenCalledWith("SH");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button")).toHaveTextContent("上海");
  });

  it("uses defaultValue and follows a controlled value", () => {
    const { rerender } = render(<Select options={options} defaultValue="BJ" />);
    expect(screen.getByRole("button")).toHaveTextContent("北京");
    rerender(<Select options={options} value="SH" />);
    expect(screen.getByRole("button")).toHaveTextContent("上海");
  });

  it("marks the selected option with aria-selected", () => {
    render(<Select options={options} value="BJ" />);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("option", { name: "北京" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("option", { name: "上海" })).toHaveAttribute("aria-selected", "false");
  });

  it("closes on Escape", () => {
    render(<Select options={options} />);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("closes the listbox when the trigger tabs away", () => {
    render(<Select options={options} />);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("button"), { key: "Tab" });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("selects an option with ArrowDown + Enter after keyboard opening", () => {
    const onChange = vi.fn();
    render(<Select options={options} onChange={onChange} />);
    const trigger = screen.getByRole("button");
    trigger.focus();
    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(trigger.getAttribute("aria-activedescendant")).toBeTruthy();
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("SH");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button")).toHaveTextContent("上海");
  });

  it("supports Home/End and Space/Enter to pick the highlighted option", () => {
    const onChange = vi.fn();
    render(<Select options={options} onChange={onChange} />);
    const trigger = screen.getByRole("button");
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    fireEvent.keyDown(trigger, { key: "End" });
    fireEvent.keyDown(trigger, { key: " " });
    expect(onChange).toHaveBeenCalledWith("SH");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    fireEvent.keyDown(trigger, { key: "Home" });
    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("BJ");
  });

  it("points aria-activedescendant and aria-controls at the open listbox", () => {
    render(<Select options={options} value="SH" />);
    fireEvent.click(screen.getByRole("button"));
    const trigger = screen.getByRole("button");
    const listboxId = trigger.getAttribute("aria-controls");
    expect(listboxId).toBeTruthy();
    expect(document.getElementById(listboxId!)).toHaveAttribute("role", "listbox");
    const activeId = trigger.getAttribute("aria-activedescendant");
    expect(activeId).toBeTruthy();
    expect(document.getElementById(activeId!)).toHaveAttribute("aria-selected", "true");
  });

  it("clears via keyboard Enter on the clear button and refocuses the trigger", () => {
    const onChange = vi.fn();
    render(<Select allowClear onChange={onChange} options={options} value="BJ" />);
    const clear = screen.getByRole("button", { name: "清空" });
    clear.focus();
    fireEvent.keyDown(clear, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "北京" }));
  });

  it("clears via Space on the clear button without opening the listbox", () => {
    const onChange = vi.fn();
    render(<Select allowClear onChange={onChange} options={options} value="BJ" />);
    fireEvent.keyDown(screen.getByRole("button", { name: "清空" }), { key: " " });
    expect(onChange).toHaveBeenCalledWith("");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("closes on outside click", () => {
    render(
      <div>
        <Select options={options} />
        <span data-testid="outside">外部</span>
      </div>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByTestId("outside"));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("does not open when disabled", () => {
    render(<Select options={options} disabled />);
    const trigger = screen.getByRole("button");
    expect(trigger).toBeDisabled();
    fireEvent.click(trigger);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("clears the value via the clear button (onChange '')", () => {
    const onChange = vi.fn();
    render(<Select allowClear onChange={onChange} options={options} value="BJ" />);
    fireEvent.click(screen.getByRole("button", { name: "清空" }));
    expect(onChange).toHaveBeenCalledWith("");
  });

  it("renders a top label", () => {
    render(<Select label="城市" options={options} />);
    expect(screen.getByText("城市")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "城市" })).toBeInTheDocument();
  });

  it("supports an explicit accessible name for a non-string label", () => {
    render(<Select aria-label="按城市筛选" label={<strong>城市</strong>} options={options} />);
    expect(screen.getByRole("button", { name: "按城市筛选" })).toBeInTheDocument();
  });

  it("renders an empty listbox without crashing when options are empty", () => {
    render(<Select options={[]} />);
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(screen.queryByRole("option")).not.toBeInTheDocument();
  });
});
