import type { ReleaseInfo } from "../lib/github";

/** 内置更新日志：保证离线 PWA 或尚未发布 GitHub Release 时也能正常查看历史更新 */
export const BUILTIN_RELEASES: ReleaseInfo[] = [
  {
    tag_name: "v3.0.0",
    name: "全球机场贵宾厅查询：国内外全量接入与多渠道、多卡种升级",
    published_at: "2026-12-09T08:00:00Z",
    html_url: "https://github.com/kongdayan/abc-lounge-finder/releases/tag/v3.0.0",
    body: [
      "### 品牌与数据升级",
      "- 品牌升级为「全球机场贵宾厅查询」，全量接入龙腾国内 **176 座机场 / 844 间贵宾厅** 与农行 Visa 境外 **521 座机场 / 989 间贵宾厅**，合计 **1,833 间 / 697 座机场**",
      "### 多渠道 × 多卡种架构",
      "- 新增「范围（国内 / 境外）」与「我的卡片（农行 Visa 境外）」筛选；卡片偏好在本地持久化保存，URL 分享链接优先且不覆盖个人偏好",
      "- 贵宾厅卡片新增「龙腾」渠道徽章与「农行 Visa」适用卡徽章，预留悦途等后续渠道扩展位（预留渠道尚未接入数据）",
      "### 桌面端布局优化",
      "- 搜索栏与范围 / 卡片筛选同行整合，收紧顶栏与页脚，**1440×760** 笔记本首屏完整展示 **3 张卡片**",
      "### 收藏兼容",
      "- 原有 **989 条境外记录** 内容指纹 **100% 保持不变**，老用户收藏无损兼容",
    ].join("\n"),
  },
  {
    tag_name: "v2.2.0",
    name: "首屏加载、离线弱网秒开与检索响应全面提速",
    published_at: "2026-12-09T03:30:00Z",
    html_url: "https://github.com/kongdayan/abc-lounge-finder/releases/tag/v2.2.0",
    body: [
      "### 加载与离线弱网提速",
      "- 首页增加 `/lounges.json` 与 `/lounges.meta.json` 预加载（`preload`），与主脚本并行下载，消除首屏串行请求瀑布流",
      "- Service Worker 升级为 **Stale-While-Revalidate**：二次访问与机场弱网场景下直接秒出本地缓存，同时后台静默刷新最新数据",
      "- 构建期剔除 `dist/lounges.json` 冗余 `searchText`（客户端一次性按需补全），并预生成紧凑拼音索引 `dist/pinyin-index.json`、彻底移除浏览器端 302 KB `pinyin-pro` 分包与主线程转拼音计算（JS + 数据总 gzip 体积下降 **37.8%**）",
      "### 交互响应与稳定性",
      "- 修复生产构建重复打包两份 React 的问题（配置 `resolve.dedupe`），减小主包体积并消除运行时钩子异常",
      "- 搜索与高亮接入 React 19 `useDeferredValue`，URL 同步增加 150ms 防抖，卡片接入 `React.memo` 与稳定回调（展开/收藏单卡不再触发其余卡片重渲染），中文排序复用 `Intl.Collator`",
    ].join("\n"),
  },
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
