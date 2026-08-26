import { Component, type ErrorInfo, type ReactNode } from "react";

type ErrorBoundaryProps = { children: ReactNode };
type ErrorBoundaryState = { hasError: boolean };

/** 全局错误边界：渲染出错时展示带刷新的兜底页，避免整页白屏 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error("页面渲染错误:", error, info);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <main className="app-shell">
        <div className="empty-state" style={{ marginTop: 96 }}>
          <p>页面渲染失败，请刷新重试。</p>
          <button type="button" className="retry-button" onClick={() => window.location.reload()}>
            刷新页面
          </button>
        </div>
      </main>
    );
  }
}
