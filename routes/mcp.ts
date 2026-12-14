// POST /mcp  MCP サーバー（Streamable HTTP、状態なし、読み取り専用）。中身は src/mcp.ts
// GET  /mcp  ブラウザで開いたら導入方法のページへ。MCP のクライアントには 405（SSE の常時接続は持たない）
import { defineHandler } from "void";
import { handleMcp } from "../src/mcp";
import { imageSearch } from "../src/mcp-tools";
import { originOf } from "../src/present";
import { siteUrl } from "../src/site";

export const POST = defineHandler(async (c) => {
  const origin = originOf(c.req.url);
  // ブラウザからの呼び出しは、このサイトと手元の開発用ツール（MCP Inspector など）だけ受ける。
  // DNS リバインディング対策として、MCP の仕様が Origin の確認を求めている
  const from = c.req.header("Origin");
  if (from && !isAllowedOrigin(from, origin)) {
    return c.json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Origin not allowed" } }, 403);
  }
  const res = await handleMcp(c.req.raw, imageSearch(origin));
  c.header("Cache-Control", "no-store");
  if (res.body === undefined) return c.body(null, res.status as 202);
  return c.json(res.body, res.status as 200);
});

export const GET = defineHandler((c) => {
  if ((c.req.header("Accept") ?? "").includes("text/html")) return c.redirect("/ai", 302);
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
    if (u.origin === self || u.origin === siteUrl()) return true;
    return u.hostname === "localhost" || u.hostname === "127.0.0.1";
  } catch {
    return false;
  }
}
