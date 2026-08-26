import { ChevronsDownUp, FilterX, Heart } from "lucide-react";

type ResultMetaProps = {
  resultCount: number;
  favoritesOnly: boolean;
  favoriteCount: number;
  onToggleFavoritesOnly: () => void;
  expandedCount: number;
  onCollapseAll: () => void;
  hasAnyCondition: boolean;
  onClear: () => void;
};

/** 结果统计行：找到 N 条 + 收藏/收起全部/清空（按钮常驻占位，避免布局跳动） */
export function ResultMeta({
  resultCount,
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
        找到 <strong>{resultCount}</strong> 条结果
        <em className={`fav-note ${favoritesOnly ? "visible" : ""}`}>仅看收藏</em>
      </span>
      <div className="result-meta-actions">
        <button
          type="button"
          className={`chip-button ${favoritesOnly ? "active" : ""}`}
          onClick={onToggleFavoritesOnly}
          disabled={favoriteCount === 0}
          aria-pressed={favoritesOnly}
        >
          <Heart size={16} aria-hidden="true" fill={favoritesOnly ? "currentColor" : "none"} />
          收藏{favoriteCount > 0 ? ` ${favoriteCount}` : ""}
        </button>
        <button
          type="button"
          className="chip-button"
          onClick={onCollapseAll}
          disabled={expandedCount === 0}
        >
          <ChevronsDownUp aria-hidden="true" size={16} />
          收起全部
        </button>
        <button type="button" className="chip-button" onClick={onClear} disabled={!hasAnyCondition}>
          <FilterX aria-hidden="true" size={17} />
          清空
        </button>
      </div>
    </div>
  );
}
