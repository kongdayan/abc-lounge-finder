import { useEffect } from "react";

/** 弹窗打开时监听 Esc 键关闭 */
export function useEscape(open: boolean, onEscape: () => void) {
  useEffect(() => {
    if (!open) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") onEscape();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onEscape]);
}
