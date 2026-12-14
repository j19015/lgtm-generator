// 旧 URL（lgtm-generator.<account>.workers.dev）で開かれたページを、独自ドメイン（SITE_URL）へ 301 で移す。
// 検索エンジンの評価を1つの URL に集め、GitHub ログインのコールバックも独自ドメインだけにするため。
// 画像（/i/）と API（/api/）は移さない。すでに PR に貼られた Markdown や古い拡張が、そのまま動き続けるように
import { defineMiddleware } from "void";
import { siteUrl } from "../src/site";

const LEGACY_HOST_PREFIX = "lgtm-generator.";

export default defineMiddleware(async (c, next) => {
  const url = new URL(c.req.url);
  const target = siteUrl();
  if (
    target &&
    url.hostname.startsWith(LEGACY_HOST_PREFIX) &&
    url.hostname.endsWith(".workers.dev") &&
    (c.req.method === "GET" || c.req.method === "HEAD") &&
    !url.pathname.startsWith("/api/") &&
    !url.pathname.startsWith("/i/") &&
    !url.pathname.startsWith("/__void")
  ) {
    return new Response(null, { status: 301, headers: { Location: `${target}${url.pathname}${url.search}` } });
  }
  await next();
});
