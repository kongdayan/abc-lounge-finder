import { BookOpen, MessageSquare } from "lucide-react";
import { Button } from "@abc-lounge/ui";

type TopBarProps = {
  total: number;
  countries: number;
  cities: number;
  onOpenReleaseNotes: () => void;
  onOpenFeedback: () => void;
};

/** 精简顶栏：桌面单行、移动端标题与按钮同行 + 统计信息独立通栏，避免窄屏挤压 */
export function TopBar({
  total,
  countries,
  cities,
  onOpenReleaseNotes,
  onOpenFeedback,
}: TopBarProps) {
  return (
    <header className="topbar">
      <h1>全球机场贵宾厅查询</h1>
      {total > 0 && (
        <p className="topbar-stats" aria-label="数据概览">
          <span>{total} 间贵宾厅</span>
          <span aria-hidden="true">/</span>
          <span>{countries} 个国家与地区</span>
          <span aria-hidden="true">/</span>
          <span>{cities} 座城市</span>
        </p>
      )}
      <div className="topbar-actions">
        <Button
          type="default"
          size="sm"
          icon={<BookOpen aria-hidden="true" size={15} />}
          aria-label="更新日志"
          onClick={onOpenReleaseNotes}
        >
          <span className="topbar-action-label">更新日志</span>
        </Button>
        <Button
          type="default"
          size="sm"
          icon={<MessageSquare aria-hidden="true" size={15} />}
          aria-label="意见反馈"
          onClick={onOpenFeedback}
        >
          <span className="topbar-action-label">意见反馈</span>
        </Button>
      </div>
    </header>
  );
}
