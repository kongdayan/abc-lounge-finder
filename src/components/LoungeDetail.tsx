import { Building2, MapPin, Plane, ShieldCheck } from "lucide-react";
import type { Lounge } from "../types";

/** 卡片内联展开的详情：机场/航站楼/安检/出发类型 + 位置指引 */
export function LoungeDetail({ lounge }: { lounge: Lounge }) {
  return (
    <div className="card-detail">
      <div className="info-list">
        <div>
          <Plane aria-hidden="true" size={18} />
          <span>机场</span>
          <strong>{lounge.airport}</strong>
        </div>
        <div>
          <Building2 aria-hidden="true" size={18} />
          <span>航站楼</span>
          <strong>{lounge.terminal || "—"}</strong>
        </div>
        <div>
          <ShieldCheck aria-hidden="true" size={18} />
          <span>安检类型</span>
          <strong>{lounge.securityType}</strong>
        </div>
        <div>
          <MapPin aria-hidden="true" size={18} />
          <span>出发类型</span>
          <strong>{lounge.departureType}</strong>
        </div>
      </div>
      <div className="directions">
        <span>位置指引</span>
        <p>{lounge.directions || "暂无位置指引"}</p>
      </div>
    </div>
  );
}
