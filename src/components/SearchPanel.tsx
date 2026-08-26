import { useState } from "react";
import type { FilterKey } from "../types";
import { FilterGrid } from "./FilterGrid";
import { ResultMeta } from "./ResultMeta";
import { SearchBar } from "./SearchBar";

type SearchPanelProps = {
  query: string;
  onQueryChange: (value: string) => void;
  filters: Record<FilterKey, string>;
  options: Record<FilterKey, string[]>;
  onFilterChange: (key: FilterKey, value: string) => void;
  activeFilterCount: number;
  resultCount: number;
  favoritesOnly: boolean;
  favoriteCount: number;
  onToggleFavoritesOnly: () => void;
  expandedCount: number;
  onCollapseAll: () => void;
  onClear: () => void;
};

/** 查询条件面板：搜索框 + 筛选区（移动端可折叠）+ 结果统计行 */
export function SearchPanel({
  query,
  onQueryChange,
  filters,
  options,
  onFilterChange,
  activeFilterCount,
  resultCount,
  favoritesOnly,
  favoriteCount,
  onToggleFavoritesOnly,
  expandedCount,
  onCollapseAll,
  onClear,
}: SearchPanelProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  return (
    <section className="search-panel" aria-label="查询条件">
      <SearchBar
        query={query}
        onQueryChange={onQueryChange}
        filtersOpen={filtersOpen}
        onToggleFiltersOpen={() => setFiltersOpen((value) => !value)}
        activeFilterCount={activeFilterCount}
      />
      <div className={`filters-collapsible ${filtersOpen ? "open" : ""}`}>
        <FilterGrid filters={filters} options={options} onFilterChange={onFilterChange} />
      </div>
      <ResultMeta
        resultCount={resultCount}
        favoritesOnly={favoritesOnly}
        favoriteCount={favoriteCount}
        onToggleFavoritesOnly={onToggleFavoritesOnly}
        expandedCount={expandedCount}
        onCollapseAll={onCollapseAll}
        hasAnyCondition={activeFilterCount > 0}
        onClear={onClear}
      />
    </section>
  );
}
