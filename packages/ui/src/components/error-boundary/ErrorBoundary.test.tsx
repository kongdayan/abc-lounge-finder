import { useState, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ErrorBoundary } from "./ErrorBoundary";

/** 可通过模块级开关控制的「首次抛错」组件，用于验证 reset 恢复路径 */
let shouldThrow = true;

/** 必定抛错的子组件（显式 ReactElement 返回类型，保证是合法 JSX 组件） */
function Boom({ message = "kaboom" }: { message?: string }): ReactElement {
  throw new Error(message);
}

/** 抛出任意值的子组件（验证 React 边界对非 Error 抛出物的处理） */
function ThrowsValue({ value }: { value: unknown }): ReactElement {
  throw value;
}

function Flaky() {
  if (shouldThrow) throw new Error("flaky");
  return <p>恢复了</p>;
}

/** 点击触发的错误（出错前焦点在边界外的触发按钮上），用于验证 reset 后焦点归还 */
function TriggeredHarness() {
  const [boom, setBoom] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setBoom(true)}>
        触发错误
      </button>
      <ErrorBoundary
        fallbackRender={(_error, reset) => (
          <button
            type="button"
            onClick={() => {
              reset();
              setBoom(false);
            }}
          >
            恢复
          </button>
        )}
      >
        {boom ? <Boom message="点击崩溃" /> : <p>稳定内容</p>}
      </ErrorBoundary>
    </div>
  );
}

// vitest 未开启 globals，需手动注册 RTL 清理，避免测试间 DOM 残留；
// 抛错用例会触发 React 自带 console.error，统一 spy 抑制并在 afterEach 恢复
beforeEach(() => {
  shouldThrow = true;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("ErrorBoundary", () => {
  it("无错误时正常渲染 children", () => {
    render(
      <ErrorBoundary>
        <p>正常内容</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText("正常内容")).toBeInTheDocument();
  });

  it("子组件抛错：展示默认兜底（role=alert/错误信息/重试按钮）并回调 onError", () => {
    const onError = vi.fn();
    render(
      <ErrorBoundary onError={onError}>
        <Boom message="数据缺失" />
      </ErrorBoundary>,
    );

    expect(screen.getByText("出了点问题")).toBeInTheDocument();
    expect(screen.getByText("数据缺失")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "重试" })).toBeInTheDocument();
    expect(onError).toHaveBeenCalledTimes(1);
    const [error, info] = onError.mock.calls[0] as [unknown, { componentStack: string | null }];
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe("数据缺失");
    expect(typeof info.componentStack).toBe("string");
  });

  it("点击重试：恢复渲染（错误不再抛出时展示 children）", () => {
    render(
      <ErrorBoundary>
        <Flaky />
      </ErrorBoundary>,
    );
    expect(screen.getByText("flaky")).toBeInTheDocument();

    // 模拟故障恢复后点击重试
    shouldThrow = false;
    fireEvent.click(screen.getByRole("button", { name: "重试" }));
    expect(screen.getByText("恢复了")).toBeInTheDocument();
  });

  it("提供 fallback 时优先渲染 fallback", () => {
    render(
      <ErrorBoundary fallback={<p>自定义兜底</p>}>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByText("自定义兜底")).toBeInTheDocument();
    expect(screen.queryByText("出了点问题")).not.toBeInTheDocument();
  });

  it("fallbackRender 接收 error 与 reset，reset 可恢复渲染", () => {
    let received: { error?: unknown; reset?: () => void } = {};

    render(
      <ErrorBoundary
        fallbackRender={(error, reset) => {
          received = { error, reset };
          return (
            <button type="button" onClick={reset}>
              重新加载
            </button>
          );
        }}
      >
        <Flaky />
      </ErrorBoundary>,
    );

    expect(received.error).toBeInstanceOf(Error);
    expect((received.error as Error).message).toBe("flaky");
    expect(typeof received.reset).toBe("function");

    shouldThrow = false;
    fireEvent.click(screen.getByRole("button", { name: "重新加载" }));
    expect(screen.getByText("恢复了")).toBeInTheDocument();
  });

  it("捕获非 Error 抛出物（字符串）：默认兜底收敛展示内容（P2-5）", () => {
    render(
      <ErrorBoundary>
        <ThrowsValue value="纯字符串错误" />
      </ErrorBoundary>,
    );
    expect(screen.getByText("出了点问题")).toBeInTheDocument();
    expect(screen.getByText("纯字符串错误")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("fallbackRender 收到任意抛出物（不只是 Error 实例）（P2-5）", () => {
    let captured: unknown = null;
    render(
      <ErrorBoundary
        fallbackRender={(error) => {
          captured = error;
          return <p>兜底已渲染</p>;
        }}
      >
        <ThrowsValue value={{ code: 500 }} />
      </ErrorBoundary>,
    );
    expect(screen.getByText("兜底已渲染")).toBeInTheDocument();
    expect(captured).toEqual({ code: 500 });
    expect(captured).not.toBeInstanceOf(Error);
  });

  it("错误由点击触发时：reset 后焦点归还给出错前的触发元素（P2-4）", () => {
    render(<TriggeredHarness />);
    const trigger = screen.getByRole("button", { name: "触发错误" });
    trigger.focus();
    fireEvent.click(trigger);

    expect(screen.getByRole("button", { name: "恢复" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "恢复" }));
    expect(screen.getByText("稳定内容")).toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });
});
