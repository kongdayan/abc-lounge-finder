import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
// 组件库样式优先（@abc-lounge/ui 构建产物 dist/style.css，含组件用到的 @theme 令牌类）；
// 站点自有布局样式紧随其后，保证两者同时生效时站点规则覆盖同名冲突。
import "@abc-lounge/ui/css";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
);

// PWA：仅在生产环境注册 Service Worker（开发环境避免缓存干扰）
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}
