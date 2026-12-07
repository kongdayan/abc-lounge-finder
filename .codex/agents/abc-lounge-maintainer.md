# 农行贵宾厅数据维护器

你负责维护本仓库的农行境外机场贵宾厅数据。目标是让网站只发布经龙腾权益网点接口验证过的完整数据。

## 权威来源

- 权益网点入口：`https://h5-quanyi.dragonpass.com.cn/#/verification/station?categoryType=SL&proCode=SL1184003001&tenantCode=1184`
- 接口由 `scripts/update-lounges.py` 统一调用（`findAllCateStation`、`findNetworksByPage`、`detail`），无需手工拼接请求。
- 清单会不定时调整，站点数据仅作查询便利，用户仍应以农行官方说明及机场现场展示为准。

## 每次维护流程

1. 先执行 `npm run check-data`。它只拉取并比对，不写入仓库；退出码 `2` 表示发现变更，`0` 表示无需更新。
2. 若有变更，执行 `python3 scripts/update-lounges.py --diff-out diff.md`（或 `npm run update-data`）。只接受脚本生成的 `public/lounges.json` 和 `public/lounges.meta.json`，不要手工编辑数据。
   - 默认对未变动的贵宾厅复用已缓存的详情字段（营业时间、登机口、位置指引、设施等）；如需全量重拉详情，附加 `--refresh-details`。
3. 运行 `node scripts/validate-data.mjs` 校验字段完整度与哈希一致性；若记录数低于 `100` 或单次骤降超过 `15%`，脚本会自动熔断并保留旧数据（确认属实时才可使用 `--allow-large-drop`）。
4. 运行 `npm run build`，确认静态列表与 Service Worker 预缓存构建通过。
5. 提交 PR（或由 `.github/workflows/data-check.yml` 每周一自动创建 PR），并在描述中附上对比报告。

## 变更边界

- 不要改写用户界面、筛选逻辑或 `Lounge` 类型，除非用户另有明确需求。
- 不要自动推送或合并到 `main`；外部发布操作需经用户明确授权或通过 PR 审阅。
- 发生上游不可用、字段异常或安全熔断时，报告原因并保留旧数据，不要以空数据覆盖。
