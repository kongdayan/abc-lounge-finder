/** 意见反馈接收接口（Cloudflare Pages Function，路径 /api/feedback）。
 *  反馈写入 KV（binding: FEEDBACK），附带 IP 与时间便于排查；同一 IP 60 秒内限提交一次。 */

type Env = {
  FEEDBACK: {
    get(key: string): Promise<string | null>;
    put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  };
};

type Context = { request: Request; env: Env };

const json = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });

export async function onRequestPost({ request, env }: Context): Promise<Response> {
  const payload: unknown = await request.json().catch(() => null);
  if (!payload || typeof payload !== "object")
    return json(400, { ok: false, error: "请求格式不正确" });

  const {
    content: rawContent,
    contact: rawContact,
    context: rawContext,
  } = payload as Record<string, unknown>;
  const content = typeof rawContent === "string" ? rawContent.trim() : "";
  const contact = typeof rawContact === "string" ? rawContact.trim().slice(0, 200) : "";
  const context = typeof rawContext === "string" ? rawContext.slice(0, 1000) : "";

  if (!content) return json(400, { ok: false, error: "反馈内容不能为空" });
  if (content.length > 5000) return json(400, { ok: false, error: "反馈内容过长" });

  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  const rateLimitKey = `rl/${ip}`;
  if (await env.FEEDBACK.get(rateLimitKey)) {
    return json(429, { ok: false, error: "提交过于频繁，请稍后再试" });
  }

  const now = new Date();
  const key = `feedback/${now.toISOString().replace(/:/g, "-")}-${crypto.randomUUID().slice(0, 8)}`;
  await env.FEEDBACK.put(
    key,
    JSON.stringify({ content, contact, context, ip, at: now.toISOString() }),
  );
  await env.FEEDBACK.put(rateLimitKey, "1", { expirationTtl: 60 });

  return json(200, { ok: true });
}

export function onRequestGet(): Response {
  return json(405, { ok: false, error: "Method Not Allowed" });
}
