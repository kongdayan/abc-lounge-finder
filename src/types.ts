import type { ChannelId } from "./data/programs";

export type Lounge = {
  /** 内容指纹（由核心 10 字段哈希得出），不随行序或扩展字段变化，收藏可长期稳定指向同一间贵宾厅 */
  id: string;
  scope: "domestic" | "overseas";
  channels: ChannelId[];
  cards: string[];
  /** 扩容前的行号，仅用于迁移最早版本的数字收藏；后续排序不改变此值。 */
  legacyId?: number;
  continent: string;
  country: string;
  city: string;
  airport: string;
  code: string;
  terminal: string;
  name: string;
  departureType: string;
  securityType: string;
  directions: string;
  /** 营业时间（如 24小时营业 / 06:00-22:00） */
  businessHours?: string;
  /** 登机口提示（如 登机口F3,F4） */
  boardingGate?: string;
  /** 儿童政策 */
  childrenPolicy?: string;
  /** 标准服务时长与服务须知 */
  serviceNote?: string;
  /** 提供的设施与餐食标签（如 WiFi、冷热餐食、淋浴设施） */
  facilities?: string[];
  searchText: string;
};

export type FilterKey =
  "continent" | "country" | "city" | "code" | "departureType" | "securityType";

/** 数据文件的元信息（来源、记录数、更新时间），由数据维护脚本生成 */
export type LoungesMeta = {
  sourcePage: string;
  sources?: {
    id: string;
    name: string;
    scope: Lounge["scope"];
    channel: ChannelId;
    card: string | null;
    sourcePage: string;
    airports: number;
    records: number;
  }[];
  sourceApi?: string;
  sourceWorkbook?: string;
  worksheet?: string;
  records: number;
  sha256: string;
  updatedAt: string;
};

export type ProgramFilters = {
  scope: "" | Lounge["scope"];
  card: string;
};
