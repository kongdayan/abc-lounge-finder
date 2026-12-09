import { pinyin } from "pinyin-pro";

// 与原客户端索引保持相同的字段、顺序和转换选项，仅在构建/开发服务器与测试中使用。
const PINYIN_FIELDS = ["country", "city", "airport", "terminal", "name", "directions"];

export function buildPinyinIndex(lounges) {
  return Object.fromEntries(
    lounges.map((lounge) => {
      const text = PINYIN_FIELDS.map((field) => lounge[field]).join(" ");
      const chars = pinyin(text, { toneType: "none", type: "array", nonZh: "consecutive" });
      return [lounge.id, chars.join("").replace(/\s+/g, "").toLowerCase()];
    }),
  );
}
