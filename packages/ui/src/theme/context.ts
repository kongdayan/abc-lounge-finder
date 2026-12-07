import { createContext, useContext } from "react";
import type { ThemeOverrides } from "./ConfigProvider";

export interface ConfigContextValue {
  theme?: ThemeOverrides;
}

export const ConfigContext = createContext<ConfigContextValue>({});

/** 读取当前 ConfigProvider 配置（组件内部使用） */
export function useConfig(): ConfigContextValue {
  return useContext(ConfigContext);
}
