// 公開 API（/api/images 以下）の「無い」「使えないメソッド」も、ほかのエラーと同じ JSON（{ error }）で返す（第2期 V6）。
// 素のままだと text/plain の "Not Found" で CORS の値も付かず、ほかのサイトのブラウザからは理由が読めなかった。
// - OPTIONS（ブラウザの事前確認）には 204 で、GET だけ使えることを返す
// - 末尾のスラッシュ（/api/images/）は外した URL へ 308 で送る
// ログイン（/api/auth）や投稿（/api/uploads）は触らない
import { defineMiddleware } from "void";

const PUBLIC_API = /^\/api\/images(\/|$)/;

export default defineMiddleware(async (c, next) => {
  const path = c.req.path;
  if (!PUBLIC_API.test(path)) return next();

  if (c.req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, HEAD",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "86400",
      },
    });
  }
  if (path.length > 1 && path.endsWith("/") && (c.req.method === "GET" || c.req.method === "HEAD")) {
    const url = new URL(c.req.url);
    url.pathname = path.replace(/\/+$/, "");
    return new Response(null, { status: 308, headers: { Location: url.toString(), "Access-Control-Allow-Origin": "*" } });
  }

  await next();
  const res = c.res;
  if ((res.status === 404 || res.status === 405) && !(res.headers.get("Content-Type") ?? "").includes("application/json")) {
    // ルートのあるパスに、使えないメソッドで来たとき（Hono は 404 を返す）は 405 にする
    const action = /^\/api\/images\/[^/]+\/(copy|report)$/.test(path);
    const allowed = action ? "POST" : path === "/api/images" ? "GET, HEAD, POST" : "GET, HEAD";
    const known = action || /^\/api\/images(\/[^/]+)?$/.test(path);
    const wrongMethod = res.status === 405 || (res.status === 404 && known && !allowed.split(", ").includes(c.req.method));
    c.res = new Response(JSON.stringify({ error: wrongMethod ? "使えないメソッドです" : "見つかりません" }), {
      status: wrongMethod ? 405 : 404,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-store",
        ...(wrongMethod ? { Allow: allowed } : {}),
      },
    });
  }
});
