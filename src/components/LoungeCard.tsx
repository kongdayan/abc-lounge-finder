import { ChevronDown, Heart } from "lucide-react";
import type { Lounge } from "../types";
import { Highlight } from "./Highlight";
import { LoungeDetail } from "./LoungeDetail";

type LoungeCardProps = {
  lounge: Lounge;
  query: string;
  expanded: boolean;
  favorite: boolean;
  onToggleExpand: (id: string) => void;
  onToggleFavorite: (id: string) => void;
};

/** 单条贵宾厅卡片：名称完整展示，操作按钮独立放在卡片底部 */
export function LoungeCard({
  lounge,
  query,
  expanded,
  favorite,
  onToggleExpand,
  onToggleFavorite,
}: LoungeCardProps) {
  return (
    <article className={`result-card ${expanded ? "expanded" : ""}`}>
      <div className="result-card-row">
        <button
          type="button"
          className="result-card-toggle"
          aria-expanded={expanded}
          onClick={() => onToggleExpand(lounge.id)}
        >
          <span className="code">
            <Highlight value={lounge.code} query={query} />
          </span>
          <span className="result-main">
            <strong>
              <Highlight value={lounge.name} query={query} />
            </strong>
            <small>
              <Highlight value={lounge.city} query={query} /> ·{" "}
              <Highlight value={lounge.airport} query={query} /> ·{" "}
              <Highlight value={lounge.terminal} query={query} />
            </small>
          </span>
        </button>
        <div className="result-card-actions">
          <span className="badge">{lounge.securityType}</span>
          <button
            type="button"
            className={`expand-button ${expanded ? "open" : ""}`}
            aria-expanded={expanded}
            aria-label={expanded ? `收起 ${lounge.name}` : `展开 ${lounge.name}`}
            onClick={() => onToggleExpand(lounge.id)}
          >
            <ChevronDown size={18} aria-hidden="true" className="chevron" />
          </button>
          <button
            type="button"
            className={`fav-button ${favorite ? "on" : ""}`}
            aria-pressed={favorite}
            aria-label={favorite ? `取消收藏 ${lounge.name}` : `收藏 ${lounge.name}`}
            onClick={() => onToggleFavorite(lounge.id)}
          >
            <Heart size={19} aria-hidden="true" fill={favorite ? "currentColor" : "none"} />
          </button>
        </div>
      </div>
      <div className={`card-detail-wrap ${expanded ? "open" : ""}`}>
        <div className="card-detail-clip">
          <LoungeDetail lounge={lounge} />
        </div>
      </div>
    </article>
  );
}
