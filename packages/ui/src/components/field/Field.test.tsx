import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Select } from "../select";
import { Field } from "./Field";

afterEach(cleanup);

describe("Field", () => {
  it("renders label, required star and the control", () => {
    render(
      <Field label="城市" required>
        <input aria-label="城市输入" />
      </Field>,
    );
    expect(screen.getByText("城市")).toBeInTheDocument();
    expect(screen.getByText("*")).toBeInTheDocument();
    expect(screen.getByText("*")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });

  it("shows the error and hides the hint when an error is present", () => {
    render(
      <Field error="必填" hint="小提示" label="城市">
        <input aria-label="i" />
      </Field>,
    );
    expect(screen.getByText("必填")).toHaveClass("text-danger");
    expect(screen.getByRole("alert")).toHaveTextContent("必填");
    expect(screen.queryByText("小提示")).not.toBeInTheDocument();
  });

  it("shows the hint when there is no error", () => {
    render(
      <Field hint="小提示" label="城市">
        <input aria-label="i" />
      </Field>,
    );
    expect(screen.getByText("小提示")).toBeInTheDocument();
    expect(screen.queryByText("*")).not.toBeInTheDocument();
  });

  it("links the control to the error via aria-describedby", () => {
    render(
      <Field error="必填" label="城市">
        <input aria-label="i" />
      </Field>,
    );
    const describedBy = screen.getByRole("textbox").getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy!)).toHaveTextContent("必填");
  });

  it("associates the label with the control id via htmlFor", () => {
    render(
      <Field label="城市">
        <input />
      </Field>,
    );
    const input = screen.getByLabelText("城市");
    expect(screen.getByRole("textbox")).toBe(input);
    const label = screen.getByText("城市").closest("label");
    expect(label).not.toBeNull();
    expect(label!.getAttribute("for")).toBe(input.id);
    expect(input.id).toBeTruthy();
  });

  it("does not render a label element when the child is not an element", () => {
    render(<Field label="城市">自定义控件</Field>);
    expect(screen.getByText("自定义控件")).toBeInTheDocument();
    expect(screen.queryByText("城市")?.closest("label")).toBeNull();
  });

  it("works with a non-element child (skips aria association)", () => {
    render(
      <Field error="必填" label="城市">
        自定义控件
      </Field>,
    );
    expect(screen.getByText("自定义控件")).toBeInTheDocument();
    expect(screen.getByText("必填")).toBeInTheDocument();
  });

  it("propagates id/aria-describedby association into a Select trigger", () => {
    render(
      <Field label="城市" error="请选择城市" required>
        <Select options={[{ label: "北京", value: "BJ" }]} />
      </Field>,
    );
    const trigger = screen.getByRole("button");
    const describedBy = trigger.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy!)).toHaveTextContent("请选择城市");
    expect(trigger.id).toBeTruthy();
    const label = screen.getByText("城市").closest("label");
    expect(label!.getAttribute("for")).toBe(trigger.id);
  });

  it("keeps an existing aria-describedby on the control when linking hint/error", () => {
    render(
      <div>
        <Field hint="小提示" label="城市">
          <input aria-label="i" aria-describedby="custom-note" />
        </Field>
        <span id="custom-note">自定义说明</span>
      </div>,
    );
    const describedBy = screen.getByRole("textbox").getAttribute("aria-describedby");
    expect(describedBy).toContain("custom-note");
    expect(describedBy).toContain("-hint");
    expect(document.getElementById("custom-note")).toHaveTextContent("自定义说明");
  });
});
