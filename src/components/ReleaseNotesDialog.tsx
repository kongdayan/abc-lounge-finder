import { useEffect, useState, type ReactNode } from "react";
import { BookOpen } from "lucide-react";
import { BUILTIN_RELEASES } from "../data/changelog";
import { fetchReleases, type ReleaseInfo } from "../lib/github";
import { Modal, Spin, Tag } from "@abc-lounge/ui";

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

function mergeReleases(remote: ReleaseInfo[]): ReleaseInfo[] {
  const map = new Map<string, ReleaseInfo>();
  for (const item of BUILTIN_RELEASES) map.set(item.tag_name, item);
  for (const item of remote) {
    if (item.tag_name) map.set(item.tag_name, item);
  }
  return Array.from(map.values()).sort(
    (a, b) => new Date(b.published_at).getTime() - new Date(a.published_at).getTime(),
  );
}

/** 更新日志弹窗（外壳已切换为 @abc-lounge/ui 的 Modal + Spin + Tag）：
 *  合并内置日志与 GitHub Releases，离线或未发 Release 时仍可查看完整更新记录。 */
export function ReleaseNotesDialog({ open, onClose }: ReleaseNotesDialogProps) {
  const [result, setResult] = useState<FetchResult | null>(null);
  const [prevOpen, setPrevOpen] = useState(open);

  // 打开时先展示内置日志，同时后台拉取 GitHub Releases 合并
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) setResult({ data: BUILTIN_RELEASES });
  }

  useEffect(() => {
    if (!open) return;
    let alive = true;
    fetchReleases()
      .then((data) => {
        if (alive) setResult({ data: mergeReleases(data) });
      })
      .catch(() => {
        // 离线或 GitHub API 限流时保留内置更新日志，不报错打断阅读
        if (alive) setResult({ data: BUILTIN_RELEASES });
      });
    return () => {
      alive = false;
    };
  }, [open]);

  if (!open) return null;

  return (
    <Modal
      open
      onClose={onClose}
      width={640}
      title={
        <span className="inline-flex items-center gap-2">
          <BookOpen aria-hidden="true" size={18} />
          更新日志
        </span>
      }
    >
      {result === null && (
        <div className="py-2">
          <Spin size="sm" tip="正在加载…" />
        </div>
      )}
      {result !== null && "error" in result && <p className="dialog-note error">{result.error}</p>}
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
              <Tag color="brand">{release.tag_name}</Tag>
              <time className="release-date" dateTime={release.published_at}>
                {formatDate(release.published_at)}
              </time>
            </div>
            {release.name && <h3 className="release-title">{release.name}</h3>}
            {release.body && <div className="release-body">{renderBlocks(release.body)}</div>}
          </article>
        ))}
    </Modal>
  );
}
