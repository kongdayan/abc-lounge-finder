import type { ReleaseInfo } from "../lib/github";

/** 内置更新日志：保证离线 PWA 或尚未发布 GitHub Release 时也能正常查看历史更新 */
export const BUILTIN_RELEASES: ReleaseInfo[] = [
  {
    tag_name: "v2.1.0",
    name: "龙腾实时数据源 + 页面重构、iOS/PWA 与访问统计支持",
    published_at: "2026-12-07T08:30:00Z",
    html_url: "https://github.com/kongdayan/abc-lounge-finder/releases",
    body: [
      "### 数据同步",
      "- 切换数据源至龙腾权益网点实时接口（`SL1184003001`），同步最新 **989 间** 境外机场贵宾厅（覆盖 521 座机场）",
      "- 全量补齐贵宾厅 **营业时间**、**登机口提示**、**设施与餐食**、**儿童政策** 及 **服务须知**；营业时间与登机口提示直接在未展开卡片中高亮展示",
      "- 新增每周一自动巡检 GitHub Actions 工作流，发现变更自动创建 PR 并附带增删与更名对比报告",
      "### 页面与体验优化",
      "- 统一顶栏、搜索栏与结果列表宽度，收紧首屏冗余高度，提升查找效率",
      "- 贵宾厅卡片统一底部展示核心设施图标（淋浴、WiFi、酒水饮料、吸烟室、残疾人通道），收费项以琥珀金 `¥` 区分，桌面悬停 / 手机轻触弹出提示",
      "- 新增“设施高亮”多选下拉面板（20 项全量胶囊平铺，本地持久化），命中项在卡片与详情中自动置前高亮且不过滤隐藏其他贵宾厅",
      "- 详情页支持一键复制完整位置指引与营业时间，标注“暂时关闭”的贵宾厅自动高亮提醒",
      "- 补全 iOS Safari / 刘海屏安全区适配、防输入框自动缩放与 PWA 离线预缓存（`lounges.json` 首次访问即缓存）",
      "- 配置 CSP 白名单以原生支持 Cloudflare Web Analytics 访问统计",
    ].join("\n"),
  },
  {
    tag_name: "v2.0.0",
    name: "组件库化与可用性增强",
    published_at: "2026-08-26T16:00:00Z",
    html_url: "https://github.com/kongdayan/abc-lounge-finder/releases",
    body: [
      "- 引入 `@abc-lounge/ui` 组件库重构搜索框、筛选器、卡片折叠与弹窗",
      "- 支持拼音检索、收藏夹本地持久化、筛选状态 URL 分享",
      "- 新增在线意见反馈（Cloudflare Pages Function + KV）与离线静态列表页 `/lounges.html`",
    ].join("\n"),
  },
];
