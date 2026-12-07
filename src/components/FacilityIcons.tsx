import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { FacilityMeta } from "../lib/facilities";

type FacilityIconBadgeProps = {
  facility: FacilityMeta;
  variant?: "icon" | "chip";
  highlighted?: boolean;
};

/** 单个设施图标：桌面端悬停显示 tips，移动端手指轻触显示 tips 且不触发展开/收起 */
export function FacilityIconBadge({
  facility,
  variant = "icon",
  highlighted = false,
}: FacilityIconBadgeProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLSpanElement>(null);
  const Icon = facility.icon;

  useEffect(() => {
    if (!open) return;
    function handleOutside(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", handleOutside);
    return () => document.removeEventListener("pointerdown", handleOutside);
  }, [open]);

  function handleClick(event: MouseEvent<HTMLSpanElement>) {
    event.stopPropagation();
    event.preventDefault();
    setOpen((value) => !value);
  }

  const iconSize = variant === "chip" ? 13 : 14;

  return (
    <span
      ref={rootRef}
      role="button"
      tabIndex={0}
      aria-label={facility.tooltip}
      onClick={handleClick}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.stopPropagation();
          event.preventDefault();
          setOpen((value) => !value);
        } else if (event.key === "Escape") {
          setOpen(false);
        }
      }}
      className={`fac-badge fac-variant-${variant} ${facility.paid ? "paid" : "free"} ${highlighted ? "highlighted" : ""} ${open ? "tip-open" : ""}`}
    >
      <Icon aria-hidden="true" size={iconSize} />
      {variant === "chip" && <span className="fac-chip-label">{facility.label}</span>}
      {facility.paid && (
        <span className="fac-paid-mark" aria-hidden="true">
          ¥
        </span>
      )}
      <span role="tooltip" className="fac-tooltip">
        {facility.tooltip}
      </span>
    </span>
  );
}
