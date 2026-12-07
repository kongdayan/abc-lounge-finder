import {
  Accessibility,
  Apple,
  Armchair,
  Baby,
  Bath,
  BedDouble,
  Briefcase,
  CheckCircle2,
  Cigarette,
  Clock,
  Cookie,
  CreditCard,
  CupSoda,
  Dumbbell,
  Gamepad2,
  Laptop,
  Leaf,
  Luggage,
  Monitor,
  Moon,
  Newspaper,
  Phone,
  PlaneTakeoff,
  Printer,
  ShowerHead,
  Sparkles,
  Tv,
  Users,
  Utensils,
  Wifi,
  Wind,
  Wine,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { Lounge } from "../types";

export type FacilityMeta = {
  raw: string;
  label: string;
  paid: boolean;
  icon: LucideIcon;
  tooltip: string;
};

export type CardFacilityItem = FacilityMeta & {
  highlighted: boolean;
};

export type ServiceFilterKey =
  | "shower"
  | "wifi"
  | "drinks"
  | "hotFood"
  | "snacks"
  | "smoking"
  | "accessible"
  | "open24h"
  | "charging"
  | "luggage"
  | "sleep"
  | "spa"
  | "family"
  | "view"
  | "restroom"
  | "veggie"
  | "office"
  | "prayer"
  | "entertainment"
  | "virtualCard";

export type ServiceFilterDef = {
  key: ServiceFilterKey;
  label: string;
  icon: LucideIcon;
  pattern?: RegExp;
  match: (lounge: Lounge) => boolean;
};

const PAID_PATTERN = /收费|付费/;
const CARE_SERVICES_STORAGE_KEY = "abc-lounge-care-services-v1";

export const SERVICE_FILTERS: readonly ServiceFilterDef[] = [
  {
    key: "shower",
    label: "淋浴",
    icon: ShowerHead,
    pattern: /淋浴/,
    match: (lounge) => Boolean(lounge.facilities?.some((f) => /淋浴/.test(f))),
  },
  {
    key: "wifi",
    label: "WiFi",
    icon: Wifi,
    pattern: /wifi|网络/i,
    match: (lounge) => Boolean(lounge.facilities?.some((f) => /wifi|网络/i.test(f))),
  },
  {
    key: "drinks",
    label: "酒水饮料",
    icon: Wine,
    pattern: /酒精|香槟|非酒精饮料|^饮料$|茶水/,
    match: (lounge) =>
      Boolean(lounge.facilities?.some((f) => /酒精|香槟|非酒精饮料|^饮料$|茶水/.test(f))),
  },
  {
    key: "hotFood",
    label: "冷热餐食",
    icon: Utensils,
    pattern: /餐食|点餐|自助餐/,
    match: (lounge) => Boolean(lounge.facilities?.some((f) => /餐食|点餐|自助餐/.test(f))),
  },
  {
    key: "snacks",
    label: "小吃水果",
    icon: Cookie,
    pattern: /小吃|小食|水果/,
    match: (lounge) => Boolean(lounge.facilities?.some((f) => /小吃|小食|水果/.test(f))),
  },
  {
    key: "smoking",
    label: "吸烟室",
    icon: Cigarette,
    pattern: /吸烟/,
    match: (lounge) => Boolean(lounge.facilities?.some((f) => /吸烟/.test(f))),
  },
  {
    key: "accessible",
    label: "残疾人通道",
    icon: Accessibility,
    pattern: /残疾人/,
    match: (lounge) => Boolean(lounge.facilities?.some((f) => /残疾人/.test(f))),
  },
  {
    key: "open24h",
    label: "24小时",
    icon: Clock,
    match: (lounge) => /24\s*小时|24\s*h/i.test(lounge.businessHours ?? ""),
  },
  {
    key: "charging",
    label: "充电",
    icon: Zap,
    pattern: /充电/,
    match: (lounge) => Boolean(lounge.facilities?.some((f) => /充电/.test(f))),
  },
  {
    key: "luggage",
    label: "行李寄存",
    icon: Luggage,
    pattern: /行李寄存/,
    match: (lounge) => Boolean(lounge.facilities?.some((f) => /行李寄存/.test(f))),
  },
  {
    key: "sleep",
    label: "睡眠舱/休息区",
    icon: BedDouble,
    pattern: /睡眠|包间|休息区/,
    match: (lounge) => Boolean(lounge.facilities?.some((f) => /睡眠|包间|休息区/.test(f))),
  },
  {
    key: "spa",
    label: "按摩/SPA",
    icon: Armchair,
    pattern: /按摩|massage|spa|美甲/i,
    match: (lounge) => Boolean(lounge.facilities?.some((f) => /按摩|massage|spa|美甲/i.test(f))),
  },
  {
    key: "family",
    label: "母婴/儿童/家庭",
    icon: Baby,
    pattern: /婴儿|母婴|儿童|家庭/,
    match: (lounge) => Boolean(lounge.facilities?.some((f) => /婴儿|母婴|儿童|家庭/.test(f))),
  },
  {
    key: "view",
    label: "跑道景观",
    icon: PlaneTakeoff,
    pattern: /跑道|观景/,
    match: (lounge) => Boolean(lounge.facilities?.some((f) => /跑道|观景/.test(f))),
  },
  {
    key: "restroom",
    label: "洗手间",
    icon: Bath,
    pattern: /洗手间/,
    match: (lounge) => Boolean(lounge.facilities?.some((f) => /洗手间/.test(f))),
  },
  {
    key: "veggie",
    label: "素食/清真",
    icon: Leaf,
    pattern: /素食|清真|伊斯兰/,
    match: (lounge) => Boolean(lounge.facilities?.some((f) => /素食|清真|伊斯兰/.test(f))),
  },
  {
    key: "office",
    label: "办公/打印/会议",
    icon: Briefcase,
    pattern: /打印|传真|电脑|会议|商务/,
    match: (lounge) => Boolean(lounge.facilities?.some((f) => /打印|传真|电脑|会议|商务/.test(f))),
  },
  {
    key: "prayer",
    label: "祈祷室",
    icon: Moon,
    pattern: /祈祷/,
    match: (lounge) => Boolean(lounge.facilities?.some((f) => /祈祷/.test(f))),
  },
  {
    key: "entertainment",
    label: "电视/报刊/游戏",
    icon: Tv,
    pattern: /电视|报刊|图书|游戏|观影/,
    match: (lounge) => Boolean(lounge.facilities?.some((f) => /电视|报刊|图书|游戏|观影/.test(f))),
  },
  {
    key: "virtualCard",
    label: "支持虚拟卡",
    icon: CreditCard,
    pattern: /虚拟卡/,
    match: (lounge) => Boolean(lounge.facilities?.some((f) => /虚拟卡/.test(f))),
  },
];

const VALID_SERVICE_KEYS = new Set<string>(SERVICE_FILTERS.map((s) => s.key));

export function loadCaredServices(): Set<ServiceFilterKey> {
  try {
    const raw = localStorage.getItem(CARE_SERVICES_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(
      parsed.filter(
        (v): v is ServiceFilterKey => typeof v === "string" && VALID_SERVICE_KEYS.has(v),
      ),
    );
  } catch {
    return new Set();
  }
}

export function saveCaredServices(keys: ReadonlySet<ServiceFilterKey>) {
  try {
    localStorage.setItem(CARE_SERVICES_STORAGE_KEY, JSON.stringify(Array.from(keys)));
  } catch {
    // 忽略隐私模式写入失败
  }
}

function matchIcon(name: string): LucideIcon {
  if (/淋浴/.test(name)) return ShowerHead;
  if (/wifi|网络/i.test(name)) return Wifi;
  if (/酒精|香槟/.test(name)) return Wine;
  if (/饮料|茶水/.test(name)) return CupSoda;
  if (/吸烟/.test(name)) return Cigarette;
  if (/残疾人/.test(name)) return Accessibility;
  if (/餐食|点餐|自助餐|清真|伊斯兰/.test(name)) return Utensils;
  if (/小吃|小食/.test(name)) return Cookie;
  if (/水果/.test(name)) return Apple;
  if (/素食/.test(name)) return Leaf;
  if (/充电/.test(name)) return Zap;
  if (/空调/.test(name)) return Wind;
  if (/航班|列车|提醒/.test(name)) return Monitor;
  if (/报刊|图书/.test(name)) return Newspaper;
  if (/电视|观影/.test(name)) return Tv;
  if (/电脑/.test(name)) return Laptop;
  if (/打印|传真/.test(name)) return Printer;
  if (/电话/.test(name)) return Phone;
  if (/行李/.test(name)) return Luggage;
  if (/睡眠|包间/.test(name)) return BedDouble;
  if (/休息|按摩|massage|spa|美甲/i.test(name)) return Armchair;
  if (/婴儿|母婴|儿童/.test(name)) return Baby;
  if (/家庭/.test(name)) return Users;
  if (/会议|商务/.test(name)) return Briefcase;
  if (/跑道|观景|登机|安检|通道|电瓶车|检票|柜台/.test(name)) return PlaneTakeoff;
  if (/洗手间/.test(name)) return Bath;
  if (/祈祷/.test(name)) return Moon;
  if (/游戏/.test(name)) return Gamepad2;
  if (/健身/.test(name)) return Dumbbell;
  if (/虚拟卡/.test(name)) return CreditCard;
  if (/休息室/.test(name)) return CheckCircle2;
  return Sparkles;
}

export function classifyFacility(raw: string): FacilityMeta {
  const paid = PAID_PATTERN.test(raw);
  const icon = matchIcon(raw);
  const tooltip = paid ? `${raw} · 需额外收费` : raw;
  return { raw, label: raw, paid, icon, tooltip };
}

/** 判断某条原始设施文案是否命中用户选中的“关心服务” */
export function isFacilityCared(
  raw: string,
  caredServices: ReadonlySet<ServiceFilterKey>,
): boolean {
  if (caredServices.size === 0) return false;
  for (const def of SERVICE_FILTERS) {
    if (caredServices.has(def.key) && def.pattern && def.pattern.test(raw)) {
      return true;
    }
  }
  return false;
}

export function isOpen24hCared(
  lounge: Lounge,
  caredServices: ReadonlySet<ServiceFilterKey>,
): boolean {
  return caredServices.has("open24h") && /24\s*小时|24\s*h/i.test(lounge.businessHours ?? "");
}

function findBestFacilityForDef(facilities: string[], def: ServiceFilterDef): FacilityMeta | null {
  if (def.key === "drinks") {
    const alcoholMatches = facilities.filter((f) => /酒精|香槟/.test(f)).map(classifyFacility);
    const softDrinkMatches = facilities
      .filter((f) => /非酒精饮料|^饮料$|茶水/.test(f))
      .map(classifyFacility);
    if (alcoholMatches.length > 0) {
      const chosen = alcoholMatches.find((m) => !m.paid) ?? alcoholMatches[0];
      const extra = softDrinkMatches.length > 0 ? "（另含非酒精饮料）" : "";
      return {
        ...chosen,
        tooltip: chosen.paid ? `${chosen.raw} · 需额外收费${extra}` : `${chosen.raw}${extra}`,
      };
    }
    return softDrinkMatches[0] ?? null;
  }
  if (!def.pattern) return null;
  const matches = facilities.filter((f) => def.pattern!.test(f)).map(classifyFacility);
  if (matches.length === 0) return null;
  const chosen = matches.find((m) => !m.paid) ?? matches[0];
  return { ...chosen, icon: def.icon };
}

const DEFAULT_CARD_KEYS: readonly ServiceFilterKey[] = [
  "shower",
  "wifi",
  "drinks",
  "smoking",
  "accessible",
];

/** 提取卡片底部统一展示的设施图标：
 *  始终包含 5 项默认核心图标 + 用户额外勾选的“关心服务”命中的图标；命中的排在前面高亮展示 */
export function getCardFacilities(
  lounge: Lounge,
  caredServices: ReadonlySet<ServiceFilterKey>,
): CardFacilityItem[] {
  const facilities = lounge.facilities;
  if (!facilities || facilities.length === 0) return [];

  const highlightedItems: CardFacilityItem[] = [];
  const normalItems: CardFacilityItem[] = [];
  const includedKeys = new Set<ServiceFilterKey>();

  // 先放用户关心的服务（命中的高亮并置前）
  for (const def of SERVICE_FILTERS) {
    if (!caredServices.has(def.key) || def.key === "open24h") continue;
    const found = findBestFacilityForDef(facilities, def);
    if (found) {
      highlightedItems.push({ ...found, highlighted: true });
      includedKeys.add(def.key);
    }
  }

  // 再补齐未在上面出现过的默认 5 项核心图标
  for (const key of DEFAULT_CARD_KEYS) {
    if (includedKeys.has(key)) continue;
    const def = SERVICE_FILTERS.find((s) => s.key === key);
    if (!def) continue;
    const found = findBestFacilityForDef(facilities, def);
    if (found) {
      normalItems.push({ ...found, highlighted: false });
      includedKeys.add(key);
    }
  }

  return [...highlightedItems, ...normalItems];
}
