// POST /mcp  MCP サーバー（Streamable HTTP、状態なし、読み取り専用）。中身は src/mcp.ts
// GET  /mcp  ブラウザで開いたら説明のページ（/docs/mcp）へ。MCP のクライアントには 405（SSE の常時接続は持たない）
import { defineHandler } from "void";
import { handleMcp } from "../src/mcp";
import { imageSearch } from "../src/mcp-tools";
import { originOf } from "../src/present";
import { siteUrl } from "../src/site";

const MAX_BODY_BYTES = 64 * 1024;

export const POST = defineHandler(async (c) => {
  const origin = originOf(c.req.url);
  // ブラウザからの呼び出しは、このサイトからだけ受ける（CORS は出さない）。
  // DNS リバインディング対策として、MCP の仕様が Origin の確認を求めている
  const from = c.req.header("Origin");
  if (from && !isAllowedOrigin(from, origin)) {
    return c.json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Origin not allowed" } }, 403);
  }
  // 大きすぎる本文は読まずに断る（ツールの引数は数十バイトで足りる）
  if (Number(c.req.header("Content-Length") ?? 0) > MAX_BODY_BYTES) {
    return c.json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Request too large" } }, 413);
  }
  const res = await handleMcp(c.req.raw, imageSearch(origin));
  c.header("Cache-Control", "no-store");
  if (res.body === undefined) return c.body(null, res.status as 202);
  return c.json(res.body, res.status as 200);
});

export const GET = defineHandler((c) => {
  if ((c.req.header("Accept") ?? "").includes("text/html")) return c.redirect("/docs/mcp", 302);
  c.header("Allow", "POST");
  return c.json({ error: "This MCP endpoint accepts POST only." }, 405);
});

export const DELETE = defineHandler((c) => {
  c.header("Allow", "POST");
  return c.json({ error: "This MCP server does not use sessions." }, 405);
});

function isAllowedOrigin(value: string, self: string): boolean {
  try {
    const u = new URL(value);
    return u.origin === self || u.origin === siteUrl();
  } catch {
    return false;
  }
}
