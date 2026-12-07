import { useEffect, useRef, useState } from "react";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { Badge, Button } from "@abc-lounge/ui";
import { SERVICE_FILTERS, type ServiceFilterKey } from "../lib/facilities";

type ServiceFilterDropdownProps = {
  selectedServices: ReadonlySet<ServiceFilterKey>;
  onToggleService: (key: ServiceFilterKey) => void;
  onClearServices: () => void;
};

/** 设施高亮多选下拉面板：点击展开胶囊（capsule）多选列表，收起时只占一个按钮空间 */
export function ServiceFilterDropdown({
  selectedServices,
  onToggleService,
  onClearServices,
}: ServiceFilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const count = selectedServices.size;

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="service-dropdown">
      <Button
        className={`service-dropdown-trigger ${open ? "open" : ""} ${count > 0 ? "has-selection" : ""}`}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="true"
        icon={<SlidersHorizontal aria-hidden="true" size={15} />}
      >
        设施高亮
        {count > 0 && <Badge count={count} title={`已选 ${count} 项高亮设施`} />}
        <ChevronDown aria-hidden="true" size={14} className="service-dropdown-chevron" />
      </Button>

      {open && (
        <div className="service-dropdown-panel" role="dialog" aria-label="选择要高亮的设施与服务">
          <div className="service-dropdown-head">
            <span>高亮设施（仅醒目标记，不过滤列表）</span>
            {count > 0 && (
              <button type="button" className="service-dropdown-clear" onClick={onClearServices}>
                <X aria-hidden="true" size={12} />
                清空所选
              </button>
            )}
          </div>
          <div className="service-filter-chips">
            {SERVICE_FILTERS.map((item) => {
              const Icon = item.icon;
              const active = selectedServices.has(item.key);
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onToggleService(item.key)}
                  className={`service-filter-chip ${active ? "active" : ""}`}
                >
                  <Icon aria-hidden="true" size={14} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
