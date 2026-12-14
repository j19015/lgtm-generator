// GET /api/images/random  公開中の画像から1枚（Chrome 拡張の「おまかせ」用）
import { defineHandler } from "void";
import { originOf, present } from "../../../src/present";
import { randomPublished } from "../../../src/sample";

export const GET = defineHandler(async (c) => {
  // 404 もほかのサイトから読めるよう、先に付ける（/docs/api）
  c.header("Access-Control-Allow-Origin", "*");
  // ORDER BY RANDOM() は公開中の全行を読むので使わない（src/sample.ts）
  const row = await randomPublished();
  if (!row) return c.json({ error: "まだ画像がありません" }, 404);
  // 素のオブジェクトを返すと Void が Response.json で作り直し、c.header() の値が消える。c.json() で返す
  return c.json({ image: present(row, originOf(c.req.url)) }, 200, { "Cache-Control": "no-store" });
});
