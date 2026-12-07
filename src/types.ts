export type Lounge = {
  /** 内容指纹（由核心 10 字段哈希得出），不随行序或扩展字段变化，收藏可长期稳定指向同一间贵宾厅 */
  id: string;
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
  sourceApi?: string;
  sourceWorkbook?: string;
  worksheet?: string;
  records: number;
  sha256: string;
  updatedAt: string;
};
