import { ChevronDown, Heart } from "lucide-react";
import type { Lounge } from "../types";
import { Highlight } from "./Highlight";
import { LoungeDetail } from "./LoungeDetail";

type LoungeCardProps = {
  lounge: Lounge;
  query: string;
  expanded: boolean;
  favorite: boolean;
  onToggleExpand: (id: number) => void;
  onToggleFavorite: (id: number) => void;
};

/** 单条贵宾厅卡片：点击在卡片下方内联展开详情，右侧可收藏 */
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
          <span className="badge">{lounge.securityType}</span>
          <ChevronDown
            size={18}
            aria-hidden="true"
            className={`chevron ${expanded ? "open" : ""}`}
          />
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
      <div className={`card-detail-wrap ${expanded ? "open" : ""}`}>
        <div className="card-detail-clip">
          <LoungeDetail lounge={lounge} />
        </div>
      </div>
    </article>
  );
}
