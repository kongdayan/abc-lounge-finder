import { Field, Input, Select } from "@abc-lounge/ui";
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
          <Field label={filterLabels[key]} key={key}>
            <Input
              className="filter-input w-full min-w-0"
              value={filters.code}
              onChange={(event) => onFilterChange("code", event.target.value.toUpperCase())}
              placeholder="如 PEK"
              aria-label="按机场三字码筛选"
              autoComplete="off"
              spellCheck={false}
              allowClear
            />
          </Field>
        ) : (
          <Field label={filterLabels[key]} key={key}>
            <Select
              className="filter-select"
              value={filters[key]}
              onChange={(value) => onFilterChange(key, value)}
              options={options[key].map((value) => ({ label: value, value }))}
              placeholder="全部"
              aria-label={`按${filterLabels[key]}筛选`}
              allowClear
            />
          </Field>
        ),
      )}
    </div>
  );
}
