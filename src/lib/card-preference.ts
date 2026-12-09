import { isCardId } from "../data/programs";

export const CARD_PREFERENCE_KEY = "lounge-card-preference-v1";

export function loadCardPreference(): string {
  try {
    const value = localStorage.getItem(CARD_PREFERENCE_KEY) ?? "";
    return isCardId(value) ? value : "";
  } catch {
    return "";
  }
}

/** 只在用户主动选择（包括全部卡种）时保存，分享链接不会覆盖个人偏好。 */
export function saveCardPreference(value: string) {
  try {
    localStorage.setItem(CARD_PREFERENCE_KEY, isCardId(value) ? value : "");
  } catch {
    // 存储不可用时本次会话仍可筛选。
  }
}
