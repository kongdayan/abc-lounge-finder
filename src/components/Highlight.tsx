import type { ReactNode } from "react";

/** 把文本中匹配搜索词的部分用 <mark> 高亮 */
export function Highlight({ value, query }: { value: string; query: string }) {
  const trimmed = query.trim();
  if (!trimmed || !value) return <>{value}</>;
  const lower = value.toLowerCase();
  const needle = trimmed.toLowerCase();
  const parts: ReactNode[] = [];
  let start = 0;
  let index = lower.indexOf(needle);
  while (index >= 0) {
    if (index > start) parts.push(value.slice(start, index));
    parts.push(<mark key={index}>{value.slice(index, index + needle.length)}</mark>);
    start = index + needle.length;
    index = lower.indexOf(needle, start);
  }
  if (start < value.length) parts.push(value.slice(start));
  return <>{parts}</>;
}
