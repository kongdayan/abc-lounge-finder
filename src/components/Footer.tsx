import type { LoungesMeta } from "../types";

type FooterProps = {
  meta: LoungesMeta | null;
};

function formatDate(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric" });
}

/** 页脚：数据更新时间与来源（让用户知道清单是否新鲜）+ 第三方免责声明 */
export function Footer({ meta }: FooterProps) {
  return (
    <footer className="site-footer">
      {meta && (
        <p>
          数据截至 <time dateTime={meta.updatedAt}>{formatDate(meta.updatedAt)}</time> · 共{" "}
          {meta.records} 间 · 来源：
          <a href={meta.sourcePage} target="_blank" rel="noreferrer">
            龙腾权益网点（
            {meta.sources?.some((source) => source.scope === "domestic") ? "国内 + 境外" : "境外"}）
          </a>
          {meta.sources && (
            <span>
              {" · 权益清单："}
              {meta.sources.map((source, index) => (
                <span key={source.id}>
                  {index > 0 && " / "}
                  <a href={source.sourcePage} target="_blank" rel="noreferrer">
                    {source.name}
                  </a>
                  {`（${source.records} 间）`}
                </span>
              ))}
            </span>
          )}
        </p>
      )}
      <p>
        本站为第三方便利查询工具，支持添加到手机主屏幕离线使用；权益范围与使用条件请以发卡行与渠道官方说明及机场现场为准。
      </p>
    </footer>
  );
}
