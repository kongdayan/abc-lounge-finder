import { useMemo, type CSSProperties, type ReactNode } from "react";
import { ConfigContext } from "./context";
import type { ColorToken } from "./tokens";

export type ThemeOverrides = Partial<Record<ColorToken, string>>;

export interface ConfigProviderProps {
  /** 主题色覆盖（令牌名 → CSS 值），作用在包裹层上并随级联向下继承 */
  theme?: ThemeOverrides;
  children: ReactNode;
}

/**
 * 主题提供者（对标 antd ConfigProvider 的 v1 子集）。
 * 通过 CSS 变量覆盖 @theme 令牌；组件不强制依赖它，默认值来自 CSS。
 */
export function ConfigProvider({ theme, children }: ConfigProviderProps) {
  const style = useMemo<CSSProperties | undefined>(() => {
    if (!theme) return undefined;
    const vars: Record<string, string> = {};
    for (const [key, value] of Object.entries(theme)) {
      if (value) vars[`--color-${key}`] = value;
    }
    return vars as CSSProperties;
  }, [theme]);

  return (
    <ConfigContext.Provider value={theme ? { theme } : {}}>
      <div data-abc-ui-root="" style={style}>
        {children}
      </div>
    </ConfigContext.Provider>
  );
}
