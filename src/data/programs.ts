/** 渠道与卡种的唯一展示配置；预留渠道不代表已有该渠道数据。 */
export const channels = {
  dragonpass: { name: "龙腾" },
  yuetu: { name: "悦途" },
} as const;

export type ChannelId = keyof typeof channels;
export type CardProgram = {
  id: string;
  name: string;
  description: string;
  filterLabel: string;
};
export const cardPrograms: readonly CardProgram[] = [
  {
    id: "abc-visa",
    name: "农行 Visa",
    description: "农行 Visa 境外贵宾厅",
    filterLabel: "农行 Visa（境外）",
  },
];

export const scopeOptions = [
  { value: "", label: "全部" },
  { value: "domestic", label: "国内" },
  { value: "overseas", label: "境外" },
];

export function isCardId(value: string): boolean {
  return cardPrograms.some((card) => card.id === value);
}
