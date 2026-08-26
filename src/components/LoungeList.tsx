import { RotateCw, Search } from "lucide-react";
import type { Lounge } from "../types";
import { LoungeCard } from "./LoungeCard";

type LoungeListProps = {
  loading: boolean;
  error: string;
  onRetry: () => void;
  /** 当前分页展示的贵宾厅 */
  lounges: Lounge[];
  /** 筛选后的总数（用于「显示更多」） */
  totalCount: number;
  hasData: boolean;
  favoritesOnly: boolean;
  query: string;
  expandedIds: Set<string>;
  favoriteIds: Set<string>;
  onToggleExpand: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onShowMore: () => void;
};

/** 结果列表容器：加载/错误/空状态 + 卡片分页 + 显示更多 */
export function LoungeList({
  loading,
  error,
  onRetry,
  lounges,
  totalCount,
  hasData,
  favoritesOnly,
  query,
  expandedIds,
  favoriteIds,
  onToggleExpand,
  onToggleFavorite,
  onShowMore,
}: LoungeListProps) {
  return (
    <div className="results" aria-label="查询结果">
      {error && (
        <div className="empty-state">
          <Search aria-hidden="true" size={34} />
          <p>{error}</p>
          <button type="button" className="retry-button" onClick={onRetry}>
            <RotateCw aria-hidden="true" size={16} />
            重试
          </button>
        </div>
      )}
      {!error && loading && (
        <div className="empty-state">
          <Search aria-hidden="true" size={34} />
          <p>正在加载贵宾厅数据</p>
        </div>
      )}
      {!error &&
        !loading &&
        lounges.map((item) => (
          <LoungeCard
            key={item.id}
            lounge={item}
            query={query}
            expanded={expandedIds.has(item.id)}
            favorite={favoriteIds.has(item.id)}
            onToggleExpand={onToggleExpand}
            onToggleFavorite={onToggleFavorite}
          />
        ))}
      {!error && !loading && totalCount > lounges.length && (
        <button type="button" className="load-more" onClick={onShowMore}>
          显示更多（还有 {totalCount - lounges.length} 条）
        </button>
      )}
      {!error && !loading && hasData && totalCount === 0 && (
        <div className="empty-state">
          <Search aria-hidden="true" size={34} />
          <p>{favoritesOnly ? "收藏里没有符合当前条件的贵宾厅" : "没有找到匹配的贵宾厅"}</p>
        </div>
      )}
    </div>
  );
}
