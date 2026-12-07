import { Component, type ErrorInfo, type ReactNode } from "react";
import { cx } from "../../lib/cx";

export interface ErrorBoundaryProps {
  children: ReactNode;
  /** 静态兜底节点（优先级最高，提供后忽略 fallbackRender 与内置兜底） */
  fallback?: ReactNode;
  /**
   * 兜底渲染函数：接收捕获到的抛出物与 reset（恢复渲染）。
   * React 边界会捕获任意 throw（字符串/对象等），error 不保证是 Error 实例，
   * 展示前请用 `error instanceof Error` 或 String(error) 收敛。
   */
  fallbackRender?: (error: unknown, reset: () => void) => ReactNode;
  /** 错误回调（在 componentDidCatch 中调用）；抛出物同样不保证是 Error 实例 */
  onError?: (error: unknown, info: ErrorInfo) => void;
}

interface ErrorBoundaryState {
  /** 是否处于错误态（error 可能是任意 falsy 抛出物如 0/""/false，不能用真值判断） */
  hasError: boolean;
  error: unknown;
}

const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/** 任意抛出物的展示文案：Error 用 message，其余用 String 收敛 */
function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * 默认兜底：居中错误块 + 重试按钮（视觉参照现有 .empty-state / .retry-button；
 * 按钮走 primary 语义 = 品牌绿实心，同 Button primary 变体，避免跨 lane import）。
 * role="alert" 让读屏在错误发生后主动播报错误态（不依赖焦点迁移）。
 */
function DefaultFallback({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="flex min-h-[280px] flex-col items-center justify-center gap-[10px] p-[24px] text-center"
    >
      <svg
        width="48"
        height="48"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-danger"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="m15 9-6 6M9 9l6 6" />
      </svg>
      <p className="text-ink text-[15px] font-semibold">出了点问题</p>
      <p className="text-ink-muted break-all text-[13px]">{errorText(error)}</p>
      <button
        type="button"
        onClick={onRetry}
        className={cx(
          "border-brand hover:border-brand-deep hover:bg-brand-deep bg-brand text-surface inline-flex cursor-pointer items-center gap-[6px] rounded-lg border px-[11px] py-[8px] text-[14px] font-semibold",
          FOCUS_RING,
        )}
      >
        重试
      </button>
    </div>
  );
}

/**
 * 错误边界：捕获子树渲染错误并展示兜底，重试可恢复渲染。
 * 捕获物可能是任意 throw 的值（不只 Error 实例）；不自行写 console.error
 * （避免与 React 日志重复），错误统一交由 onError 收集。
 * reset 成功后尽力把焦点归还给出错前的活动元素。
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, error: null };

  /** 捕获错误瞬间仍存活的活动元素（reset 后焦点归还目标） */
  private previouslyFocused: HTMLElement | null = null;

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    // 记录出错前的焦点位置（出错子树卸载会把 activeElement 踢到 body，故排除 body）
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body) {
      this.previouslyFocused = active;
    }
    this.props.onError?.(error, info);
  }

  componentDidUpdate(_prevProps: ErrorBoundaryProps, prevState: ErrorBoundaryState) {
    if (prevState.hasError && !this.state.hasError) {
      // reset 成功恢复：焦点归还给出错前元素（可能已随崩溃子树卸载，需校验）
      const target = this.previouslyFocused;
      this.previouslyFocused = null;
      if (target && target.isConnected) target.focus();
    }
  }

  private reset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    const { fallback, fallbackRender } = this.props;
    if (fallback !== undefined) return fallback;
    if (fallbackRender) return fallbackRender(this.state.error, this.reset);
    return <DefaultFallback error={this.state.error} onRetry={this.reset} />;
  }
}
