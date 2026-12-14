// どのリクエストにも付けるセキュリティのヘッダーと、API の回数の制限（src/limits.ts）。
//
// 回数の制限は、DB を読む前に止めたいので、ログイン状態を調べる middleware（02.viewer）より前に置く。
// 画像の配信（/i/）は数えない。GitHub に貼られた画像は GitHub の camo がまとめて取りに来るため、
// IP で数えると、無関係な人の PR の画像まで止めてしまう
import { defineMiddleware } from "void";
import { env } from "void/env";
import { clientHash } from "../src/ids";
import { LIMITS, limitFor, overLimit } from "../src/limits";

export default defineMiddleware(async (c, next) => {
  const name = limitFor(c.req.method, c.req.path);
  if (name) {
    const who = await clientHash(c.req.header("CF-Connecting-IP"), env.HASH_SALT ?? "lgtm-generator");
    if (await overLimit(name, `${name}:${who}`)) {
      // MCP のクライアントは JSON-RPC の形でないと中身を読めないので、/mcp だけ形を変える（英語の文で）
      const res =
        c.req.path === "/mcp"
          ? c.json({ jsonrpc: "2.0", id: null, error: { code: -32000, message: `Rate limited. Retry after ${LIMITS[name].period} seconds.` } }, 429)
          : c.json({ error: "リクエストが多すぎます。少し待ってからもう一度どうぞ" }, 429);
      res.headers.set("Retry-After", String(LIMITS[name].period));
      res.headers.set("Cache-Control", "no-store");
      res.headers.set("Access-Control-Allow-Origin", "*");
      setSecurityHeaders(res.headers);
      return res;
    }
  }
  await next();
  try {
    setSecurityHeaders(c.res.headers);
  } catch {
    // fetch() の応答などヘッダーを書き換えられないものは、作り直してから付ける
    c.res = new Response(c.res.body, c.res);
    setSecurityHeaders(c.res.headers);
  }
});

function setSecurityHeaders(h: Headers) {
  // https だけで開く（独自ドメインは Cloudflare が証明書を出している）
  h.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  h.set("X-Content-Type-Options", "nosniff");
  // ほかのサイトの iframe に入れさせない（クリックジャッキング対策）。古いブラウザ向けに X-Frame-Options も
  h.set("X-Frame-Options", "DENY");
  // スクリプトを絞る CSP は、Void がページに直に書くスクリプトがあるので入れていない。
  // 害のない範囲だけ: iframe の禁止、<base> の書き換えと <object> の禁止
  if (!h.has("Content-Security-Policy")) {
    h.set("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'self'; object-src 'none'");
  }
  // 外のサイトへ移るときは、URL のパスやクエリを渡さない
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()");
  h.set("Cross-Origin-Opener-Policy", "same-origin");
}
