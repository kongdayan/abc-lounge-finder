import { ChevronDown, Filter, Search } from "lucide-react";

type SearchBarProps = {
  query: string;
  onQueryChange: (value: string) => void;
  filtersOpen: boolean;
  onToggleFiltersOpen: () => void;
  activeFilterCount: number;
};

/** 搜索框 + 移动端「筛选」折叠开关 */
export function SearchBar({
  query,
  onQueryChange,
  filtersOpen,
  onToggleFiltersOpen,
  activeFilterCount,
}: SearchBarProps) {
  return (
    <div className="search-row">
      <label className="search-box">
        <Search aria-hidden="true" size={22} />
        <input
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="搜索城市、机场、三字码、贵宾厅名称或位置指引"
          aria-label="搜索贵宾厅"
          autoComplete="off"
        />
      </label>
      <button
        type="button"
        className={`filter-toggle ${filtersOpen ? "open" : ""}`}
        onClick={onToggleFiltersOpen}
        aria-expanded={filtersOpen}
      >
        <Filter aria-hidden="true" size={17} />
        筛选
        <span className={`filter-badge ${activeFilterCount > 0 ? "visible" : ""}`}>
          {activeFilterCount}
        </span>
        <ChevronDown aria-hidden="true" size={15} className="toggle-chevron" />
      </button>
    </div>
  );
}
