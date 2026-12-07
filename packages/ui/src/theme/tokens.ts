/**
 * 设计令牌（TS 侧镜像，与 src/index.css 的 @theme 一一对应）。
 * 供 TS 消费者读取默认值 / 传入 ConfigProvider 做覆盖。
 */
export const tokens = {
  color: {
    canvas: "#f4f1ea",
    surface: "#ffffff",
    "surface-muted": "#f7f9f6",
    "surface-hover": "#f5fbf7",
    ink: "#19231f",
    "ink-secondary": "#58645f",
    "ink-muted": "#64706b",
    "ink-faint": "#8a9690",
    brand: "#2f7051",
    "brand-deep": "#14583a",
    "brand-code": "#115f3c",
    "brand-wash": "#f0f8f2",
    "brand-soft": "#edf7ef",
    "brand-line": "#cfe4d6",
    danger: "#d64550",
    "danger-soft": "#fdf3f4",
    mask: "rgba(25, 35, 31, 0.45)",
    line: "#d9dfd9",
    "line-soft": "#e1e7e2",
    "line-input": "#cad3cc",
    "line-strong": "#bfcac3",
    "line-chip": "#cbd4ce",
    mark: "#fee58a",
  },
  radius: {
    sm: "6px",
    md: "8px",
    modal: "10px",
    full: "999px",
  },
  shadow: {
    card: "0 10px 28px rgba(37, 47, 42, 0.06)",
    panel: "0 16px 42px rgba(37, 47, 42, 0.08)",
    modal: "0 24px 64px rgba(25, 35, 31, 0.3)",
    focus: "0 0 0 3px rgba(47, 112, 81, 0.12)",
  },
  font: {
    sans: 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
  },
} as const;

export type Tokens = typeof tokens;
export type ColorToken = keyof typeof tokens.color;
