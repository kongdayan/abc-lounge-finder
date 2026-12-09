import { Field, Select } from "@abc-lounge/ui";
import { cardPrograms, scopeOptions } from "../data/programs";
import type { ProgramFilters as Programs } from "../types";

export function ProgramFilters({
  value,
  onChange,
}: {
  value: Programs;
  onChange: (next: Programs, key: keyof Programs) => void;
}) {
  return (
    <div className="program-filters">
      <Field label="范围" className="program-filter-field">
        <Select
          size="sm"
          value={value.scope}
          options={scopeOptions}
          aria-label="范围"
          onChange={(scope) => onChange({ ...value, scope: scope as Programs["scope"] }, "scope")}
        />
      </Field>
      <Field label="我的卡片" className="program-filter-field">
        <Select
          size="sm"
          value={value.card}
          options={[
            { value: "", label: "全部卡种" },
            ...cardPrograms.map((card) => ({ value: card.id, label: card.filterLabel })),
          ]}
          aria-label="我的卡片"
          onChange={(card) => onChange({ ...value, card }, "card")}
        />
      </Field>
    </div>
  );
}
