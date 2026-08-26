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
          {meta.records} 条 · 来源：
          <a href={meta.sourcePage} target="_blank" rel="noreferrer">
            农业银行官网公开页面
          </a>
        </p>
      )}
      <p>
        本站为第三方便利查询工具，清单整理自农业银行公开页面，仅供参考；
        权益范围与使用条件请以中国农业银行官方说明及机场现场展示为准。
      </p>
    </footer>
  );
}
