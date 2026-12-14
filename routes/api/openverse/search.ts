// GET /api/openverse/search?q=cat&page=1  CC ライセンスの写真を探す
import { defineHandler } from "void";
import { searchOpenverse } from "../../../src/openverse";

export const GET = defineHandler(async (c) => {
  const q = (c.req.query("q") ?? "").trim().slice(0, 80);
  if (!q) return c.json({ error: "キーワードを入れてください" }, 400);
  const page = Math.min(20, Math.max(1, Number.parseInt(c.req.query("page") ?? "1", 10) || 1));
  try {
    const result = await searchOpenverse(q, page);
    c.header("Cache-Control", "public, max-age=600");
    return result;
  } catch (err) {
    console.error("[openverse] search failed", err instanceof Error ? err.message : err);
    return c.json({ error: "検索できませんでした。少し待ってからもう一度どうぞ" }, 502);
  }
});
