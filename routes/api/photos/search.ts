// GET /api/photos/search?q=cat&page=1  使えるライセンスの写真を探す（Wikimedia Commons）
import { defineHandler } from "void";
import { searchPhotos } from "../../../src/photos";
import { LANG_HEADER, apiText } from "../../../src/locale";

export const GET = defineHandler(async (c) => {
  const t = apiText(c.req.header(LANG_HEADER));
  const q = (c.req.query("q") ?? "").trim().slice(0, 80);
  if (!q) return c.json({ error: t("キーワードを入れてください", "Enter a keyword") }, 400);
  const page = Math.min(10, Math.max(1, Number.parseInt(c.req.query("page") ?? "1", 10) || 1));
  try {
    const result = await searchPhotos(q, page);
    c.header("Cache-Control", "public, max-age=600");
    return result;
  } catch (err) {
    console.error("[photos] search failed", err instanceof Error ? err.message : err);
    return c.json({ error: t("検索できませんでした。少し待ってからもう一度どうぞ", "Search failed. Wait a moment and try again") }, 502);
  }
});
