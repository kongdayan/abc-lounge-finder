import { useEffect, useState, type ReactNode } from "react";
import { BookOpen, X } from "lucide-react";
import { fetchReleases, type ReleaseInfo } from "../lib/github";
import { useEscape } from "../lib/useEscape";
import { useFocusTrap } from "../lib/useFocusTrap";

type ReleaseNotesDialogProps = {
  open: boolean;
  onClose: () => void;
};

type FetchResult = { data: ReleaseInfo[] } | { error: string };

/** 行内 markdown：行内代码 / 链接 / 加粗 */
function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(`[^`]+`)|(\[([^\]]+)\]\((https?:[^)\s]+)\))|(\*\*([^*]+)\*\*)/g;
  let match: RegExpExecArray | null;
  let last = 0;
  let i = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    if (match[1]) {
      nodes.push(<code key={`${keyPrefix}-c${i}`}>{match[1].slice(1, -1)}</code>);
    } else if (match[2]) {
      nodes.push(
        <a key={`${keyPrefix}-a${i}`} href={match[4]} target="_blank" rel="noreferrer">
          {match[3]}
        </a>,
      );
    } else if (match[5]) {
      nodes.push(<strong key={`${keyPrefix}-b${i}`}>{match[6]}</strong>);
    }
    last = match.index + match[0].length;
    i += 1;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

/** 轻量 markdown 块解析：标题 / 列表 / 段落 */
function renderBlocks(markdown: string): ReactNode[] {
  const blocks: ReactNode[] = [];
  let list: string[] | null = null;
  let paragraph: string[] | null = null;
  let key = 0;

  const flushList = () => {
    if (!list) return;
    const items = list;
    list = null;
    blocks.push(
      <ul key={key++}>
        {items.map((item, index) => (
          <li key={index}>{renderInline(item, `li${key}-${index}`)}</li>
        ))}
      </ul>,
    );
  };

  const flushParagraph = () => {
    if (!paragraph) return;
    const lines = paragraph;
    paragraph = null;
    blocks.push(<p key={key++}>{renderInline(lines.join(" "), `p${key}`)}</p>);
  };

  for (const line of markdown.replace(/\r\n/g, "\n").split("\n")) {
    const trimmed = line.trim();
    const heading = /^(#{1,4})\s+(.*)$/.exec(trimmed);
    const listItem = /^[-*]\s+(.*)$/.exec(trimmed);
    if (heading) {
      flushList();
      flushParagraph();
      const content = renderInline(heading[2], `h${key}`);
      blocks.push(
        heading[1].length <= 2 ? <h3 key={key++}>{content}</h3> : <h4 key={key++}>{content}</h4>,
      );
    } else if (listItem) {
      flushParagraph();
      if (!list) list = [];
      list.push(listItem[1]);
    } else if (!trimmed) {
      flushList();
      flushParagraph();
    } else {
      flushList();
      if (!paragraph) paragraph = [];
      paragraph.push(trimmed);
    }
  }
  flushList();
  flushParagraph();
  return blocks;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/** 更新日志弹窗：数据来自 GitHub Releases，发新版即可自动展示。
 *  每次打开都重新拉取（30 分钟内走本地缓存）。 */
export function ReleaseNotesDialog({ open, onClose }: ReleaseNotesDialogProps) {
  const [result, setResult] = useState<FetchResult | null>(null);
  const [prevOpen, setPrevOpen] = useState(open);
  const dialogRef = useFocusTrap<HTMLDivElement>(open);

  useEscape(open, onClose);

  // 打开时重置为加载态（渲染期状态调整，避免在 effect 里直接 setState）
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setResult(null);
  }

  useEffect(() => {
    if (!open) return;
    let alive = true;
    fetchReleases()
      .then((data) => {
        if (alive) setResult({ data });
      })
      .catch(() => {
        if (alive) setResult({ error: "更新日志加载失败，请检查网络后重试。" });
      });
    return () => {
      alive = false;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        ref={dialogRef}
        className="modal modal-wide"
        role="dialog"
        aria-modal="true"
        aria-label="更新日志"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <h2>
            <BookOpen aria-hidden="true" size={18} />
            更新日志
          </h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label="关闭更新日志">
            <X aria-hidden="true" size={18} />
          </button>
        </div>
        {result === null && <p className="dialog-note">正在加载…</p>}
        {result !== null && "error" in result && (
          <p className="dialog-note error">{result.error}</p>
        )}
        {result !== null && "data" in result && result.data.length === 0 && (
          <p className="dialog-note">
            暂无正式发布记录。到 GitHub 仓库的 Releases 页面发布后，这里会自动显示。
          </p>
        )}
        {result !== null &&
          "data" in result &&
          result.data.map((release) => (
            <article className="release-item" key={release.tag_name || release.html_url}>
              <div className="release-head">
                <span className="release-tag">{release.tag_name}</span>
                <time className="release-date" dateTime={release.published_at}>
                  {formatDate(release.published_at)}
                </time>
              </div>
              {release.name && <h3 className="release-title">{release.name}</h3>}
              {release.body && <div className="release-body">{renderBlocks(release.body)}</div>}
            </article>
          ))}
      </div>
    </div>
  );
}
