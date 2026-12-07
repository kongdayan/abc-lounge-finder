import { useState } from "react";
import {
  Baby,
  Building2,
  Check,
  Clock,
  Copy,
  Info,
  MapPin,
  Plane,
  ShieldCheck,
  Signpost,
} from "lucide-react";
import { Button, Descriptions } from "@abc-lounge/ui";
import type { Lounge } from "../types";
import { classifyFacility, isFacilityCared, type ServiceFilterKey } from "../lib/facilities";
import { FacilityIconBadge } from "./FacilityIcons";

/** 卡片内联展开的详情：机场/航站楼/安检/出发/营业时间/登机口 + 位置指引 + 设施 + 儿童与须知 */
export function LoungeDetail({
  lounge,
  caredServices,
}: {
  lounge: Lounge;
  caredServices?: ReadonlySet<ServiceFilterKey>;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    const text = [
      `${lounge.name} (${lounge.code})`,
      `${lounge.airport} · ${lounge.terminal}`,
      `${lounge.securityType} · ${lounge.departureType}`,
      lounge.businessHours ? `营业时间：${lounge.businessHours}` : "",
      lounge.boardingGate ? `登机口：${lounge.boardingGate}` : "",
      lounge.directions ? `位置指引：${lounge.directions}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // 忽略剪贴板权限拒绝
    }
  }

  const descriptionItems = [
    {
      icon: <Plane aria-hidden="true" size={16} />,
      label: "机场",
      value: <strong>{lounge.airport}</strong>,
    },
    {
      icon: <Building2 aria-hidden="true" size={16} />,
      label: "航站楼",
      value: <strong>{lounge.terminal || "—"}</strong>,
    },
    {
      icon: <ShieldCheck aria-hidden="true" size={16} />,
      label: "安检类型",
      value: <strong>{lounge.securityType}</strong>,
    },
    {
      icon: <MapPin aria-hidden="true" size={16} />,
      label: "出发类型",
      value: <strong>{lounge.departureType}</strong>,
    },
    ...(lounge.businessHours
      ? [
          {
            icon: <Clock aria-hidden="true" size={16} />,
            label: "营业时间",
            value: <strong>{lounge.businessHours}</strong>,
          },
        ]
      : []),
    ...(lounge.boardingGate
      ? [
          {
            icon: <Signpost aria-hidden="true" size={16} />,
            label: "登机口提示",
            value: <strong>{lounge.boardingGate}</strong>,
          },
        ]
      : []),
  ];

  return (
    <div className="card-detail">
      <Descriptions className="lounge-descriptions" items={descriptionItems} />

      <div className="directions">
        <div className="directions-head">
          <span>位置指引</span>
          <Button
            type="text"
            size="sm"
            className="copy-directions-btn"
            onClick={handleCopy}
            icon={
              copied ? (
                <Check aria-hidden="true" size={14} />
              ) : (
                <Copy aria-hidden="true" size={14} />
              )
            }
          >
            {copied ? "已复制" : "复制信息"}
          </Button>
        </div>
        <p>{lounge.directions || "暂无位置指引"}</p>
      </div>

      {lounge.facilities && lounge.facilities.length > 0 && (
        <div className="detail-section">
          <span className="detail-section-title">设施与餐食（琥珀色 ¥ 标记表示需额外收费）</span>
          <div className="facility-tags">
            {lounge.facilities.map((item) => (
              <FacilityIconBadge
                key={item}
                facility={classifyFacility(item)}
                variant="chip"
                highlighted={Boolean(caredServices && isFacilityCared(item, caredServices))}
              />
            ))}
          </div>
        </div>
      )}

      {(lounge.childrenPolicy || lounge.serviceNote) && (
        <div className="detail-notes">
          {lounge.childrenPolicy && (
            <p className="detail-note-row">
              <Baby aria-hidden="true" size={15} />
              <span>
                <strong>儿童政策：</strong>
                {lounge.childrenPolicy}
              </span>
            </p>
          )}
          {lounge.serviceNote && (
            <div className="detail-note-row">
              <Info aria-hidden="true" size={15} />
              <div className="service-note-text">
                <strong>服务须知：</strong>
                {lounge.serviceNote}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
