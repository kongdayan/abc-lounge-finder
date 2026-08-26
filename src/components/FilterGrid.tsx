import { ChevronDown } from "lucide-react";
import { filterKeys, filterLabels } from "../lib/filters";
import type { FilterKey } from "../types";

type FilterGridProps = {
  filters: Record<FilterKey, string>;
  options: Record<FilterKey, string[]>;
  onFilterChange: (key: FilterKey, value: string) => void;
};

/** 六个筛选条件：区域 / 国家 / 城市 / 机场代码 / 出发类型 / 安检 */
export function FilterGrid({ filters, options, onFilterChange }: FilterGridProps) {
  return (
    <div className="filters">
      {filterKeys.map((key) =>
        key === "code" ? (
          <label className="select-wrap" key={key}>
            <span>{filterLabels[key]}</span>
            <input
              value={filters.code}
              onChange={(event) => onFilterChange("code", event.target.value.toUpperCase())}
              placeholder="如 PEK"
              aria-label="按机场三字码筛选"
              autoComplete="off"
              spellCheck={false}
            />
          </label>
        ) : (
          <label className="select-wrap" key={key}>
            <span>{filterLabels[key]}</span>
            <select
              value={filters[key]}
              onChange={(event) => onFilterChange(key, event.target.value)}
            >
              <option value="">全部</option>
              {options[key].map((value) => (
                <option value={value} key={value}>
                  {value}
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden="true" size={16} />
          </label>
        ),
      )}
    </div>
  );
}
