// GET /api/images/random  公開中の画像から1枚（Chrome 拡張の「おまかせ」、GitHub Action 用）
//      ?source=commons で Wikimedia Commons の写真だけ（投稿を混ぜない）
//      ?tag=cat でそのタグの画像だけ（「猫だけおまかせ」。GIPHY の Random API の tag、Cat as a service の /cat/:tag と同じ考え）
import { defineHandler } from "void";
import { apiText, LANG_HEADER } from "../../../src/locale";
import { originOf, present } from "../../../src/present";
import { recentIdsFromCookie } from "../../../src/recent";
import { randomPublished, randomPublishedInTag } from "../../../src/sample";
import { parseSource } from "../../../src/source";
import { isTag, TAGS } from "../../../src/tags";

export const GET = defineHandler(async (c) => {
  // 404 もほかのサイトから読めるよう、先に付ける（/docs/api）
  c.header("Access-Control-Allow-Origin", "*");
  // ORDER BY RANDOM() は公開中の全行を読むので使わない（src/sample.ts）
  // サイトから呼ばれたときは、最近コピーした画像（Cookie の ID、12 件まで）を外して選ぶ
  const t = apiText(c.req.header(LANG_HEADER));
  const tag = c.req.query("tag") || undefined;
  // 知らないタグは黙って全体から選ばず、間違いだとわかるように返す（打ち間違いで猫以外が貼られないように）
  if (tag !== undefined && !isTag(tag)) {
    const keys = TAGS.map((x) => x.key).join(", ");
    return c.json({ error: t(`tag は ${keys} のどれかにしてください`, `tag must be one of ${keys}`) }, 400);
  }
  const recent = recentIdsFromCookie(c.req.header("Cookie"));
  const source = parseSource(c.req.query("source"));
  const row = tag ? await randomPublishedInTag(tag, recent, source) : await randomPublished(recent, source);
  if (!row) return c.json({ error: tag ? t("このタグの画像はまだありません", "No images with this tag yet") : "まだ画像がありません" }, 404);
  // 素のオブジェクトを返すと Void が Response.json で作り直し、c.header() の値が消える。c.json() で返す
  return c.json({ image: present(row, originOf(c.req.url)) }, 200, { "Cache-Control": "no-store" });
});
