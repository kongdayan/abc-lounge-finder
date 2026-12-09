import { useState } from "react";
import type { ServiceFilterKey } from "../lib/facilities";
import { ProgramFilters } from "./ProgramFilters";
import type { FilterKey, ProgramFilters as Programs } from "../types";
import { FilterGrid } from "./FilterGrid";
import { ResultMeta } from "./ResultMeta";
import { SearchBar } from "./SearchBar";

type SearchPanelProps = {
  programs: Programs;
  onProgramsChange: (value: Programs, key: keyof Programs) => void;
  query: string;
  onQueryChange: (value: string) => void;
  filters: Record<FilterKey, string>;
  options: Record<FilterKey, string[]>;
  onFilterChange: (key: FilterKey, value: string) => void;
  selectedServices: ReadonlySet<ServiceFilterKey>;
  onToggleService: (key: ServiceFilterKey) => void;
  onClearServices: () => void;
  activeFilterCount: number;
  resultCount: number;
  favoritesOnly: boolean;
  favoriteCount: number;
  onToggleFavoritesOnly: () => void;
  expandedCount: number;
  onCollapseAll: () => void;
  onClear: () => void;
};

/** 查询条件面板：搜索框 + 下拉筛选（移动端可折叠）+ 结果统计行（含设施高亮下拉多选，零高度跳动） */
export function SearchPanel({
  programs,
  onProgramsChange,
  query,
  onQueryChange,
  filters,
  options,
  onFilterChange,
  selectedServices,
  onToggleService,
  onClearServices,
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
      <div className="search-primary-row">
        <SearchBar
          query={query}
          onQueryChange={onQueryChange}
          filtersOpen={filtersOpen}
          onToggleFiltersOpen={() => setFiltersOpen((value) => !value)}
          activeFilterCount={activeFilterCount}
        />
        <ProgramFilters value={programs} onChange={onProgramsChange} />
      </div>
      <div className={`filters-collapsible ${filtersOpen ? "open" : ""}`}>
        <FilterGrid filters={filters} options={options} onFilterChange={onFilterChange} />
      </div>
      <ResultMeta
        resultCount={resultCount}
        selectedServices={selectedServices}
        onToggleService={onToggleService}
        onClearServices={onClearServices}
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
