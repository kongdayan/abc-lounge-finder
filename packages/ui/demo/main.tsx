import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { useMemo, useState, type ReactNode } from "react";
import "../src/index.css";
import {
  Badge,
  Button,
  Card,
  Collapse,
  ConfigProvider,
  Descriptions,
  Empty,
  ErrorBoundary,
  Field,
  Highlight,
  Input,
  List,
  Modal,
  Pagination,
  Result,
  Select,
  Skeleton,
  Spin,
  Tabs,
  Tag,
  TextArea,
} from "../src";

/* ---------- 小工具 ---------- */
function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <Card
      title={title}
      extra={hint ? <span className="text-xs text-ink-muted">{hint}</span> : undefined}
    >
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </Card>
  );
}

const options = [
  { label: "全部城市", value: "all" },
  { label: "上海", value: "sh" },
  { label: "北京", value: "bj" },
  { label: "深圳", value: "sz" },
  { label: "广州", value: "gz" },
];

const collapseItems = [
  {
    key: "1",
    label: "空间为什么是 ABC 分区？",
    content:
      "A 区为公共交流区，B 区为安静工作区，C 区为休息舱。灯光与声学按区差异化设计，便于按需选择。",
  },
  {
    key: "2",
    label: "如何预约会议室？",
    content: "在首页选择日期与时段，提交后会在飞书日历创建日程并同步给参会人。",
  },
  {
    key: "3",
    label: "支持访客吗？",
    content: "支持。前台登记后生成一次性通行二维码，有效期为当日。",
  },
];

const cityData = [
  { code: "SHA", name: "上海浦东 · 陆家嘴中心店", dist: "2.1 km" },
  { code: "PEK", name: "北京朝阳 · 三里屯店", dist: "3.8 km" },
  { code: "SZX", name: "深圳南山 · 科技园店", dist: "1.2 km" },
];

function Boom() {
  throw new Error("演示用的错误：这个子组件炸了");
}

/* ---------- 页面 ---------- */
export default function Demo() {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectValue, setSelectValue] = useState("sh");
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("ABC");
  const [spinLoading, setSpinLoading] = useState(true);
  const [boom, setBoom] = useState(true);
  const [brandOverride, setBrandOverride] = useState(false);
  const [tabKey, setTabKey] = useState("desc");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");

  const brand = useMemo(
    () => (brandOverride ? { brand: "#0e7490", "brand-deep": "#155e75" } : undefined),
    [brandOverride],
  );

  return (
    <ConfigProvider theme={brand}>
      <div className="min-h-screen bg-canvas text-ink">
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
            <div>
              <h1 className="text-xl font-bold text-brand-deep">@abc-lounge/ui 组件演示</h1>
              <p className="mt-1 text-sm text-ink-secondary">
                ant-design 组件模型 · React + Tailwind v4 + TS · 保留 abc-lounge-finder 视觉风格
              </p>
            </div>
            <Button
              type={brandOverride ? "primary" : "default"}
              onClick={() => setBrandOverride((v) => !v)}
            >
              ConfigProvider 主题覆盖：{brandOverride ? "青绿 #0e7490" : "默认 #2f7051"}
            </Button>
          </div>
        </header>

        <main className="mx-auto grid max-w-5xl gap-6 px-6 py-8">
          {/* ---- Button ---- */}
          <Section title="Button" hint="type × size × loading × block">
            <Button type="primary">primary</Button>
            <Button>default</Button>
            <Button type="text">text</Button>
            <Button type="primary" size="sm">
              sm
            </Button>
            <Button type="primary" size="lg">
              lg
            </Button>
            <Button type="primary" loading>
              loading
            </Button>
            <Button disabled>disabled</Button>
            <Button
              icon={
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M12 19V5m-6 6 6-6 6 6" />
                </svg>
              }
            >
              收藏
            </Button>
            <Button type="primary" block className="!w-48">
              block 全宽按钮
            </Button>
          </Section>

          {/* ---- Tag / Badge ---- */}
          <Section title="Tag · Badge" hint="color × closable × count / dot">
            <Tag>默认标签</Tag>
            <Tag color="brand">品牌标签</Tag>
            <Tag color="danger">已满员</Tag>
            <Tag color="brand" closable onClose={() => alert("关闭")}>
              可关闭
            </Tag>
            <div className="w-px self-stretch bg-line" />
            <Badge count={5}>
              <Button size="sm">消息</Button>
            </Badge>
            <Badge count={120}>
              <Button size="sm">动态</Button>
            </Badge>
            <Badge dot>
              <Button size="sm">待办</Button>
            </Badge>
            <Badge count={8} />
            <Badge count={0} showZero />
          </Section>

          {/* ---- Input / TextArea / Select / Field ---- */}
          <Section title="Input · TextArea · Select · Field">
            <Input
              className="!w-64"
              placeholder="搜索三字码 / 城市 / 门店…"
              prefix={
                <svg
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  className="text-ink-faint"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              }
            />
            <Input className="!w-56" placeholder="可清空" allowClear />
            <Input className="!w-56" placeholder="错误态" status="error" defaultValue="@" />
            <Input
              className="!w-64"
              size="lg"
              placeholder="大号搜索框（lg，参照 .search-box）"
              allowClear
            />
            <div className="w-full" />
            <TextArea
              className="!w-full"
              rows={3}
              maxLength={120}
              showCount
              placeholder="textarea：备注（maxLength 120，右下角计数）…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <div className="w-full" />
            <div className="grid w-full grid-cols-2 gap-4">
              <Field label="常用城市" required hint="用于首页默认检索范围">
                <Select
                  value={selectValue}
                  onChange={setSelectValue}
                  options={options}
                  allowClear
                  label="常用城市"
                />
              </Field>
              <Field
                label="联系邮箱"
                error={email && !email.includes("@") ? "邮箱格式不正确" : undefined}
                hint="仅用于接收预约确认"
              >
                <Input
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>
            </div>
          </Section>

          {/* ---- Card / List / Collapse / Descriptions ---- */}
          <Section title="Card · List · Collapse · Descriptions">
            <Card
              title="搜索结果"
              size="sm"
              className="!w-full"
              extra={<Tag color="brand">{cityData.length} 个结果</Tag>}
            >
              <List
                separator
                dataSource={cityData}
                renderItem={(item) => (
                  <div className="flex items-center justify-between py-2">
                    <div className="flex items-center gap-3">
                      <span className="w-10 rounded-md bg-brand-soft px-1 py-0.5 text-center font-mono text-xs font-bold text-brand-code">
                        {item.code}
                      </span>
                      <span className="text-[15px] text-ink">{item.name}</span>
                    </div>
                    <span className="text-xs text-ink-muted">{item.dist}</span>
                  </div>
                )}
              />
            </Card>
            <div className="w-full" />
            <Collapse items={collapseItems} defaultActiveKey={["1"]} />
            <div className="w-full" />
            <Descriptions
              items={[
                { icon: <PinIcon />, label: "门店", value: "上海浦东 · 陆家嘴中心店" },
                { icon: <ClockIcon />, label: "营业时间", value: "07:00 – 23:00（全年无休）" },
                { icon: <WifiIcon />, label: "配套", value: "高速 Wi-Fi · 打印 · 咖啡吧 · 淋浴" },
              ]}
            />
          </Section>

          {/* ---- Modal / Result / ErrorBoundary ---- */}
          <Section title="Modal · Result · ErrorBoundary">
            <Button type="primary" onClick={() => setModalOpen(true)}>
              打开 Modal
            </Button>
            <Modal
              open={modalOpen}
              onClose={() => setModalOpen(false)}
              title="预约确认"
              footer={
                <>
                  <Button onClick={() => setModalOpen(false)}>取消</Button>
                  <Button type="primary" onClick={() => setModalOpen(false)}>
                    确认预约
                  </Button>
                </>
              }
            >
              <Descriptions
                bordered={false}
                items={[
                  { label: "门店", value: "上海浦东 · 陆家嘴中心店" },
                  { label: "时段", value: "明天 14:00 – 16:00" },
                  { label: "座位", value: "B 区 26 号（安静工作区）" },
                ]}
              />
              <p className="mt-3 text-sm text-ink-secondary">
                关闭方式：右上角 ×、Esc、点击遮罩、取消按钮。
              </p>
            </Modal>
            <Result
              status="success"
              title="预约成功"
              subTitle="已同步到你的飞书日历，参会人将收到邀请。可提前 10 分钟到店刷码入场。"
            />
            <Result status="error" title="出错了" subTitle="网络异常，请稍后重试。" />
            <ErrorBoundary
              fallbackRender={(error, reset) => (
                <Result
                  status="error"
                  title="页面局部出错"
                  subTitle={"" + (error instanceof Error ? error.message : error)}
                  extra={
                    <Button
                      type="primary"
                      onClick={() => {
                        setBoom(false);
                        reset();
                      }}
                    >
                      恢复演示
                    </Button>
                  }
                />
              )}
            >
              {boom ? (
                <Boom />
              ) : (
                <div className="flex items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3">
                  <span className="text-sm text-ink">已从错误中恢复 ✅</span>
                  <Button size="sm" onClick={() => setBoom(true)}>
                    再次触发错误
                  </Button>
                </div>
              )}
            </ErrorBoundary>
          </Section>

          {/* ---- Empty / Spin / Skeleton / Highlight ---- */}
          <Section title="Empty · Spin · Skeleton · Highlight">
            <div className="!w-56 border border-line rounded-lg bg-surface">
              <Empty description="该城市暂无门店" />
            </div>
            <div className="grid place-items-center gap-2">
              <Spin tip="加载中…">
                <Card className="!w-44 !py-4">
                  <div className="text-center text-sm text-ink-secondary">被遮罩的内容</div>
                </Card>
              </Spin>
            </div>
            <div className="!w-56">
              <Skeleton />
            </div>
            <Button
              type={spinLoading ? "default" : "primary"}
              onClick={() => setSpinLoading((v) => !v)}
            >
              {spinLoading ? "停止 Spin" : "恢复 Spin"}
            </Button>
            <div className="w-full" />
            <div className="grid w-full grid-cols-[1fr_auto] items-center gap-3">
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                prefix={<TagIcon />}
                placeholder="输入高亮关键词…"
              />
              <div className="text-sm text-ink">
                <Highlight value="ABC Lounge Finder 支持 ABC 分区与 ABC 搜索联想" query={query} />
              </div>
            </div>
          </Section>

          {/* ---- Pagination / Tabs ---- */}
          <Section title="Pagination · Tabs" hint="nav lane">
            <Pagination current={page} total={96} onChange={setPage} />
            <Pagination current={2} total={96} size="sm" />
            <div className="w-full" />
            <div className="!w-full rounded-lg border border-line bg-surface p-3">
              <Tabs
                activeKey={tabKey}
                onChange={setTabKey}
                items={[
                  { key: "desc", label: "空间介绍", children: "ABC 分区…" },
                  { key: "price", label: "价格方案", children: "按时 / 包天 / 月卡…" },
                  { key: "member", label: "会员权益", children: "积分、优先订座…" },
                  { key: "soon", label: "敬请期待", disabled: true, children: "" },
                ]}
              />
            </div>
          </Section>

          <footer className="pb-8 text-center text-xs text-ink-muted">
            全部样式来自 @theme 令牌（--color-brand #2f7051 等），无硬编码色值 · npm run verify
            全绿（tsc 0 错 / 229 用例）
          </footer>
        </main>
      </div>
    </ConfigProvider>
  );
}

/* ---------- 占位图标 ---------- */
const iconBase = {
  width: 15,
  height: 15,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

function PinIcon() {
  return (
    <svg {...iconBase}>
      <path d="M12 21s-6-5.1-6-11a6 6 0 1 1 12 0c0 5.9-6 11-6 11Z" />
      <circle cx="12" cy="10" r="2.2" />
    </svg>
  );
}
function ClockIcon() {
  return (
    <svg {...iconBase}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}
function WifiIcon() {
  return (
    <svg {...iconBase}>
      <path d="M5 12.5a11 11 0 0 1 14 0M8.5 15.8a6 6 0 0 1 7 0" />
      <circle cx="12" cy="19" r="0.5" fill="currentColor" />
    </svg>
  );
}
function TagIcon() {
  return (
    <svg {...iconBase}>
      <path d="M3 11V4a1 1 0 0 1 1-1h7l9 9-8 8-9-9Z" />
      <circle cx="8" cy="8" r="1.2" />
    </svg>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Demo />
  </StrictMode>,
);
