import type { ReactNode } from "react";

import { cx } from "../../lib/cx";

export interface ListProps<T> {
  /** 数据源；空数组时渲染 empty 占位 */
  dataSource: readonly T[];
  /** 行渲染（antd List 同款签名） */
  renderItem: (item: T, index: number) => ReactNode;
  /** true 时项间加 border-line-soft 分隔线（divide-y） */
  separator?: boolean;
  /** 行稳定 key（antd List rowKey 同款函数签名）；缺省回退为行 index（数据源静态时可忽略） */
  rowKey?: (item: T, index: number) => string | number;
  /** 空数据占位；默认居中 text-ink-muted「空」 */
  empty?: ReactNode;
  className?: string;
}

/**
 * List：泛型列表（antd List 模型）。
 * 根节点 role="list"，项 role="listitem"；视觉基线：.results / .info-list。
 */
export function List<T>({
  dataSource,
  renderItem,
  separator = false,
  rowKey,
  empty,
  className,
}: ListProps<T>) {
  if (dataSource.length === 0) {
    return (
      <div
        data-abc-component="list"
        className={cx("py-[16px] text-center text-[14px] text-ink-muted", className)}
      >
        {empty ?? "空"}
      </div>
    );
  }

  return (
    <div
      role="list"
      data-abc-component="list"
      className={cx("grid", separator && "divide-y divide-line-soft", className)}
    >
      {dataSource.map((item, index) => (
        <div role="listitem" key={rowKey ? rowKey(item, index) : index}>
          {renderItem(item, index)}
        </div>
      ))}
    </div>
  );
}
