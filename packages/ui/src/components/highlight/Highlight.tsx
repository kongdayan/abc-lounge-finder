import type { ReactNode } from "react";

export interface HighlightProps {
  /** 原文本 */
  value: string;
  /** 搜索词；空串或无匹配时原样渲染，不做高亮 */
  query: string;
}

const MARK_CLASS = "bg-mark rounded-[4px] px-[2px] text-inherit";

/**
 * 搜索词高亮（typography 扩展，源自现有站点 Highlight）：
 * 用 indexOf 循环切分实现大小写不敏感的多处匹配（不依赖正则，天然免疫正则特殊字符）。
 * 匹配片段渲染为 <mark>，样式 bg-mark + 4px 圆角 + 2px 内边距（与宿主 mark 全局样式一致）。
 */
export function Highlight({ value, query }: HighlightProps) {
  const trimmed = query.trim();
  if (!trimmed || !value) return <>{value}</>;

  const lower = value.toLowerCase();
  const needle = trimmed.toLowerCase();
  const parts: ReactNode[] = [];
  let start = 0;
  let index = lower.indexOf(needle);

  while (index >= 0) {
    if (index > start) parts.push(value.slice(start, index));
    parts.push(
      <mark key={index} className={MARK_CLASS}>
        {value.slice(index, index + needle.length)}
      </mark>,
    );
    start = index + needle.length;
    index = lower.indexOf(needle, start);
  }

  if (start < value.length) parts.push(value.slice(start));
  return <>{parts}</>;
}
