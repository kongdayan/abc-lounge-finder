import type { ReactNode } from "react";
import { Button, ErrorBoundary as UiErrorBoundary, Result } from "@abc-lounge/ui";

type ErrorBoundaryProps = { children: ReactNode };

/** 全局错误边界：复用 @abc-lounge/ui 的 ErrorBoundary 实现（焦点归还/可访问名称由库内完成），
 *  保留站点原有的整页兜底视觉（.app-shell/.empty-state）与「刷新页面」行为。 */
export function ErrorBoundary({ children }: ErrorBoundaryProps) {
  return (
    <UiErrorBoundary
      onError={(error, info) => console.error("页面渲染错误:", error, info)}
      fallbackRender={() => (
        <main className="app-shell">
          <div className="empty-state" style={{ marginTop: 96 }}>
            <Result
              status="error"
              title="页面渲染失败"
              subTitle="请刷新页面重试，若持续出现可点击右上角「意见反馈」告诉我们。"
              extra={
                <Button type="primary" onClick={() => window.location.reload()}>
                  刷新页面
                </Button>
              }
            />
          </div>
        </main>
      )}
    >
      {children}
    </UiErrorBoundary>
  );
}
