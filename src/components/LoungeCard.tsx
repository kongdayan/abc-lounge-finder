import { memo } from "react";
import { ChevronDown, Clock, Heart, Signpost } from "lucide-react";
import { Button, Card, Collapse, Tag } from "@abc-lounge/ui";
import { cardPrograms, channels } from "../data/programs";
import type { Lounge } from "../types";
import { getCardFacilities, isOpen24hCared, type ServiceFilterKey } from "../lib/facilities";
import { FacilityIconBadge } from "./FacilityIcons";
import { Highlight } from "./Highlight";
import { LoungeDetail } from "./LoungeDetail";

type LoungeCardProps = {
  lounge: Lounge;
  query: string;
  caredServices: ReadonlySet<ServiceFilterKey>;
  expanded: boolean;
  favorite: boolean;
  onToggleExpand: (id: string) => void;
  onToggleFavorite: (id: string) => void;
};

const CLOSED_PATTERN = /暂时关闭|暂停/;

/** 单条贵宾厅卡片：名称完整展示，底部统一展示设施图标并高亮用户关心的服务 */
export const LoungeCard = memo(function LoungeCard({
  lounge,
  query,
  caredServices,
  expanded,
  favorite,
  onToggleExpand,
  onToggleFavorite,
}: LoungeCardProps) {
  const activeKey = expanded ? [lounge.id] : [];
  const isTemporarilyClosed = CLOSED_PATTERN.test(lounge.name);
  const hasQuickFacts = Boolean(lounge.businessHours || lounge.boardingGate);
  const cardFacilities = getCardFacilities(lounge, caredServices);
  const open24hHighlighted = isOpen24hCared(lounge, caredServices);

  function syncExpanded(keys: string[]) {
    if (keys.includes(lounge.id) !== expanded) onToggleExpand(lounge.id);
  }

  return (
    <Card
      role="article"
      aria-label={lounge.name}
      className={`result-card ${expanded ? "expanded" : ""} ${isTemporarilyClosed ? "temporarily-closed" : ""}`}
      size="sm"
    >
      <Collapse
        className="lounge-collapse"
        activeKey={activeKey}
        onChange={syncExpanded}
        items={[
          {
            key: lounge.id,
            showArrow: false,
            label: (
              <span className="result-card-toggle">
                <Tag color="brand" className="code">
                  <Highlight value={lounge.code} query={query} />
                </Tag>
                <span className="result-main">
                  <strong>
                    <Highlight value={lounge.name} query={query} />
                  </strong>
                  <small>
                    <Highlight value={lounge.city} query={query} /> ·{" "}
                    <Highlight value={lounge.airport} query={query} /> ·{" "}
                    <Highlight value={lounge.terminal} query={query} />
                  </small>
                  {hasQuickFacts && (
                    <span className="result-quick-facts">
                      {lounge.businessHours && (
                        <span
                          className={`quick-fact hours ${open24hHighlighted ? "highlighted" : ""}`}
                        >
                          <Clock aria-hidden="true" size={13} />
                          <Highlight value={lounge.businessHours} query={query} />
                        </span>
                      )}
                      {lounge.boardingGate && (
                        <span className="quick-fact gate">
                          <Signpost aria-hidden="true" size={13} />
                          <Highlight value={lounge.boardingGate} query={query} />
                        </span>
                      )}
                    </span>
                  )}
                </span>
              </span>
            ),
            content: <LoungeDetail lounge={lounge} caredServices={caredServices} />,
            extra: (
              <div className="result-card-actions">
                <div className="card-tags">
                  {lounge.channels.map((id) => (
                    <Tag key={id} className="program-tag" title={`来源渠道：${channels[id].name}`}>
                      {channels[id].name}
                    </Tag>
                  ))}
                  {cardPrograms
                    .filter((card) => lounge.cards.includes(card.id))
                    .map((card) => (
                      <Tag
                        key={card.id}
                        color="brand"
                        className="program-tag"
                        title={card.description}
                      >
                        {card.name}
                      </Tag>
                    ))}
                  <Tag className="security-tag">{lounge.securityType}</Tag>
                  {isTemporarilyClosed && (
                    <Tag color="danger" className="closed-tag">
                      暂时关闭
                    </Tag>
                  )}
                  {cardFacilities.length > 0 && (
                    <div className="card-facility-icons" aria-label="主要设施">
                      {cardFacilities.map((facility) => (
                        <FacilityIconBadge
                          key={facility.raw}
                          facility={facility}
                          variant="icon"
                          highlighted={facility.highlighted}
                        />
                      ))}
                    </div>
                  )}
                </div>
                <Button
                  type="text"
                  size="sm"
                  className={`expand-button ${expanded ? "open" : ""}`}
                  aria-expanded={expanded}
                  aria-label={expanded ? `收起 ${lounge.name}` : `展开 ${lounge.name}`}
                  icon={<ChevronDown size={18} aria-hidden="true" className="chevron" />}
                  onClick={() => onToggleExpand(lounge.id)}
                />
                <Button
                  type="text"
                  size="sm"
                  className={`fav-button ${favorite ? "on" : ""}`}
                  aria-pressed={favorite}
                  aria-label={favorite ? `取消收藏 ${lounge.name}` : `收藏 ${lounge.name}`}
                  icon={
                    <Heart size={19} aria-hidden="true" fill={favorite ? "currentColor" : "none"} />
                  }
                  onClick={() => onToggleFavorite(lounge.id)}
                />
              </div>
            ),
          },
        ]}
      />
    </Card>
  );
});
