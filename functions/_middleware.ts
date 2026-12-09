/** 将旧默认域名 abc-lounge-finder.pages.dev 301 永久重定向至主域名 lounge.anserlabs.com。
 *  仅精确匹配旧域名，不影响预览分支子域名（*.abc-lounge-finder.pages.dev）与本地开发；
 *  放行 /sw.js 以便旧域名上已安装的 Service Worker 拉取新版后自动清理缓存并注销自身。 */

type Context = {
  request: Request;
  next: () => Promise<Response>;
};

const CANONICAL_HOST = "lounge.anserlabs.com";
const LEGACY_HOSTS = new Set(["abc-lounge-finder.pages.dev"]);

export function onRequest({ request, next }: Context): Response | Promise<Response> {
  const url = new URL(request.url);
  if (LEGACY_HOSTS.has(url.hostname) && url.pathname !== "/sw.js") {
    url.protocol = "https:";
    url.hostname = CANONICAL_HOST;
    return Response.redirect(url.toString(), 301);
  }
  return next();
}
