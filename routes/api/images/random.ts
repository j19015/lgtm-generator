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
  c.header("Cache-Control", "no-store");
  return { image: present(row, originOf(c.req.url)) };
});
