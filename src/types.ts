export type Lounge = {
  /** 内容指纹（由全部字段哈希得出），不随行序变化，收藏可长期稳定指向同一间贵宾厅 */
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
  searchText: string;
};

export type FilterKey =
  "continent" | "country" | "city" | "code" | "departureType" | "securityType";

/** 数据文件的元信息（来源、记录数、更新时间），由数据维护脚本生成 */
export type LoungesMeta = {
  sourcePage: string;
  sourceWorkbook: string;
  worksheet: string;
  records: number;
  sha256: string;
  updatedAt: string;
};
