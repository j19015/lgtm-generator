// GET /api/images/random  公開中の画像から1枚（Chrome 拡張の「おまかせ」、GitHub Action 用）
//      ?source=commons で Wikimedia Commons の写真だけ（投稿を混ぜない）
import { defineHandler } from "void";
import { originOf, present } from "../../../src/present";
import { recentIdsFromCookie } from "../../../src/recent";
import { randomPublished } from "../../../src/sample";
import { parseSource } from "../../../src/source";

export const GET = defineHandler(async (c) => {
  // 404 もほかのサイトから読めるよう、先に付ける（/docs/api）
  c.header("Access-Control-Allow-Origin", "*");
  // ORDER BY RANDOM() は公開中の全行を読むので使わない（src/sample.ts）
  // サイトから呼ばれたときは、最近コピーした画像（Cookie の ID、12 件まで）を外して選ぶ
  const row = await randomPublished(recentIdsFromCookie(c.req.header("Cookie")), parseSource(c.req.query("source")));
  if (!row) return c.json({ error: "まだ画像がありません" }, 404);
  // 素のオブジェクトを返すと Void が Response.json で作り直し、c.header() の値が消える。c.json() で返す
  return c.json({ image: present(row, originOf(c.req.url)) }, 200, { "Cache-Control": "no-store" });
});
