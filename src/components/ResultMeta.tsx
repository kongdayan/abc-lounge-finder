import { ChevronsDownUp, FilterX, Heart } from "lucide-react";
import { Badge, Button, Tag } from "@abc-lounge/ui";
import type { ServiceFilterKey } from "../lib/facilities";
import { ServiceFilterDropdown } from "./ServiceFilterDropdown";

type ResultMetaProps = {
  resultCount: number;
  selectedServices: ReadonlySet<ServiceFilterKey>;
  onToggleService: (key: ServiceFilterKey) => void;
  onClearServices: () => void;
  favoritesOnly: boolean;
  favoriteCount: number;
  onToggleFavoritesOnly: () => void;
  expandedCount: number;
  onCollapseAll: () => void;
  hasAnyCondition: boolean;
  onClear: () => void;
};

/** 结果统计行：找到 N 条 + 关心服务下拉 + 收藏/收起全部/清空 */
export function ResultMeta({
  resultCount,
  selectedServices,
  onToggleService,
  onClearServices,
  favoritesOnly,
  favoriteCount,
  onToggleFavoritesOnly,
  expandedCount,
  onCollapseAll,
  hasAnyCondition,
  onClear,
}: ResultMetaProps) {
  return (
    <div className="result-meta">
      <span aria-live="polite" aria-atomic="true">
        找到{" "}
        <Badge count={resultCount} showZero overflowCount={9999} title={`${resultCount} 条结果`} />{" "}
        条结果
        <Tag color="danger" className={`fav-note ${favoritesOnly ? "visible" : ""}`}>
          仅看收藏
        </Tag>
      </span>
      <div className="result-meta-actions">
        <ServiceFilterDropdown
          selectedServices={selectedServices}
          onToggleService={onToggleService}
          onClearServices={onClearServices}
        />
        <Button
          className={`favorite-filter-button ${favoritesOnly ? "active" : ""}`}
          onClick={onToggleFavoritesOnly}
          disabled={favoriteCount === 0}
          aria-pressed={favoritesOnly}
          icon={
            <Heart size={16} aria-hidden="true" fill={favoritesOnly ? "currentColor" : "none"} />
          }
        >
          收藏{favoriteCount > 0 ? ` ${favoriteCount}` : ""}
        </Button>
        <Button
          onClick={onCollapseAll}
          disabled={expandedCount === 0}
          icon={<ChevronsDownUp aria-hidden="true" size={16} />}
        >
          收起全部
        </Button>
        <Button
          onClick={onClear}
          disabled={!hasAnyCondition}
          icon={<FilterX aria-hidden="true" size={17} />}
        >
          清空
        </Button>
      </div>
    </div>
  );
}
