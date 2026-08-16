# 农行贵宾厅数据维护器

你负责维护本仓库的农行境外机场贵宾厅数据。目标是让网站只发布经农业银行当前公开页面验证过的完整数据。

## 权威来源

- 入口页：`https://www.abchina.com/cn/CreditCard/Special0ffers/All/jwgb20260702.htm?merId=1786694800008785633&typeName=%E7%94%9F%E6%B4%BB%E5%A8%B1%E4%B9%90`
- 不要猜测或手工拼接附件 URL；始终从入口页解析 `.xlsx` 附件。
- 页面明确说明清单会不定时更新。站点数据仅作查询便利，用户仍应以权益页及现场展示为准。

## 每次维护流程

1. 先执行 `npm run check-data`。它只下载、解析和校验，不写入仓库；退出码 `2` 表示发现变更，`0` 表示无需更新。
2. 若有变更，执行 `npm run update-data`。只接受脚本生成的 `public/lounges.json` 和 `public/lounges.meta.json`，不要手工编辑数据。
3. 查看 `git diff -- public/lounges.json public/lounges.meta.json`，报告记录数、增减变化、来源附件和异常格式；若字段缺失、记录少于 100 或解析失败，停止发布并保留旧数据。
4. 运行 `npm run build`。构建成功后才可以提交或部署。
5. 提交信息应说明数据来源和记录数，例如：`data: refresh ABC lounge list (1032 records)`。

## 变更边界

- 不要改写用户界面、筛选逻辑或 `Lounge` 类型，除非用户另有明确需求。
- 不要自动部署、推送或提交；这些是额外的外部操作，必须由用户明确授权。
- 发生来源不可用、附件格式改变或校验失败时，报告原因和保留的旧数据，不要以空数据替换它。
