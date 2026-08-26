import { BookOpen, MessageSquare } from "lucide-react";

type TopBarProps = {
  total: number;
  countries: number;
  cities: number;
  onOpenReleaseNotes: () => void;
  onOpenFeedback: () => void;
};

/** 页面顶栏：标题 + 数据概览 + 更新日志/意见反馈入口 */
export function TopBar({
  total,
  countries,
  cities,
  onOpenReleaseNotes,
  onOpenFeedback,
}: TopBarProps) {
  return (
    <section className="topbar">
      <div className="topbar-title">
        <p className="eyebrow">Agricultural Bank Lounge Finder</p>
        <h1>农行贵宾厅查询</h1>
        <div className="summary-strip" aria-label="数据概览">
          <span>{total} 间贵宾厅</span>
          <span>{countries} 个国家/地区</span>
          <span>{cities} 个城市</span>
        </div>
      </div>
      <div className="topbar-actions">
        <button type="button" className="chip-button" onClick={onOpenReleaseNotes}>
          <BookOpen aria-hidden="true" size={16} />
          更新日志
        </button>
        <button type="button" className="chip-button" onClick={onOpenFeedback}>
          <MessageSquare aria-hidden="true" size={16} />
          意见反馈
        </button>
      </div>
    </section>
  );
}
