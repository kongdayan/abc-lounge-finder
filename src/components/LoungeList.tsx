import { RotateCw, Search } from "lucide-react";
import { Button, Card, Empty, List, Skeleton, Spin } from "@abc-lounge/ui";
import type { ServiceFilterKey } from "../lib/facilities";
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
  caredServices: ReadonlySet<ServiceFilterKey>;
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
  caredServices,
  expandedIds,
  favoriteIds,
  onToggleExpand,
  onToggleFavorite,
  onShowMore,
}: LoungeListProps) {
  if (error) {
    return (
      <div className="results" aria-label="查询结果">
        <Empty
          icon={<Search aria-hidden="true" size={34} />}
          description={
            <span className="empty-copy">
              {error}
              <Button
                type="primary"
                icon={<RotateCw aria-hidden="true" size={16} />}
                onClick={onRetry}
              >
                重试
              </Button>
            </span>
          }
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="results" aria-label="查询结果">
        <Spin className="loading-state" tip="正在加载贵宾厅数据">
          <div className="loading-skeletons" aria-hidden="true">
            {[0, 1, 2].map((item) => (
              <Card className="lounge-skeleton" size="sm" key={item}>
                <Skeleton paragraph={{ rows: 2, width: ["100%", "72%"] }} />
              </Card>
            ))}
          </div>
        </Spin>
      </div>
    );
  }

  return (
    <div className="results" aria-label="查询结果">
      {lounges.length > 0 && (
        <List
          className="lounge-list"
          dataSource={lounges}
          rowKey={(item) => item.id}
          renderItem={(item) => (
            <LoungeCard
              lounge={item}
              query={query}
              caredServices={caredServices}
              expanded={expandedIds.has(item.id)}
              favorite={favoriteIds.has(item.id)}
              onToggleExpand={onToggleExpand}
              onToggleFavorite={onToggleFavorite}
            />
          )}
        />
      )}
      {totalCount > lounges.length && (
        <Button className="load-more" onClick={onShowMore}>
          显示更多（还有 {totalCount - lounges.length} 条）
        </Button>
      )}
      {totalCount === 0 && (
        <Empty
          icon={<Search aria-hidden="true" size={34} />}
          description={
            hasData
              ? favoritesOnly
                ? "收藏里没有符合当前条件的贵宾厅"
                : "没有找到匹配的贵宾厅"
              : "暂无贵宾厅数据"
          }
        />
      )}
    </div>
  );
}
