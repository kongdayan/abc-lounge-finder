import { ChevronDown, Filter, Search } from "lucide-react";
import { Badge, Button, Input } from "@abc-lounge/ui";

type SearchBarProps = {
  query: string;
  onQueryChange: (value: string) => void;
  filtersOpen: boolean;
  onToggleFiltersOpen: () => void;
  activeFilterCount: number;
};

/** 搜索框（@abc-lounge/ui Input lg，支持一键清空与 iOS 搜索键盘）+ 移动端筛选折叠开关 */
export function SearchBar({
  query,
  onQueryChange,
  filtersOpen,
  onToggleFiltersOpen,
  activeFilterCount,
}: SearchBarProps) {
  return (
    <div className="search-row">
      <Input
        size="lg"
        className="search-input min-w-0 flex-1"
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="搜索城市、机场或三字码"
        aria-label="搜索贵宾厅"
        autoComplete="off"
        enterKeyHint="search"
        inputMode="search"
        allowClear
        prefix={<Search aria-hidden="true" size={20} className="text-brand" />}
      />
      <Button
        className={`filter-toggle ${filtersOpen ? "open" : ""}`}
        onClick={onToggleFiltersOpen}
        aria-expanded={filtersOpen}
        icon={<Filter aria-hidden="true" size={16} />}
      >
        筛选
        <Badge
          count={activeFilterCount}
          showZero
          className={`filter-count ${activeFilterCount === 0 ? "empty" : ""}`}
          title={`${activeFilterCount} 个已启用条件`}
        />
        <ChevronDown aria-hidden="true" size={15} className="toggle-chevron" />
      </Button>
    </div>
  );
}
