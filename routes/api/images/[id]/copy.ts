// POST /api/images/:id/copy  コピーされた回数を数える（「よく使われている」の並び順に使う）。
// 同じ人（IP のソルト付きハッシュ）が同じ画像をコピーしたら、日本時間の 1 日に 1 回だけ数える（第2期 H15）。
// IP そのものは保存しない
import { copyMarks, images } from "@schema";
import { defineHandler } from "void";
import { env } from "void/env";
import { and, db, eq, sql } from "void/db";
import { clientHash, isImageId } from "../../../../src/ids";
import { jstDay } from "../../../../src/jst";

export const POST = defineHandler(async (c) => {
  const id = c.req.param("id");
  if (!isImageId(id)) return null;
  // 無い画像の ID で印の行を増やされないよう、公開中かを先に主キーで確かめる（読むのは 1 行）
  const row = await db
    .select({ id: images.id })
    .from(images)
    .where(and(eq(images.id, id), eq(images.status, "published")))
    .get();
  if (!row) return null;
  // ハッシュのソルトに用途と日付を混ぜる。投稿者（images.created_by）や通報（reports）のハッシュと突き合わせられず、
  // 日をまたいで同じ人の行もつながらない（その日の重なりを見分けられれば足りるため）
  const day = jstDay(new Date());
  const who = await clientHash(c.req.header("CF-Connecting-IP"), `${env.HASH_SALT ?? "lgtm-generator"}:copy:${day}`);
  const marked = await db.insert(copyMarks).values({ day, clientHash: who, imageId: id }).onConflictDoNothing().returning();
  if (marked.length === 0) return null;
  await db
    .update(images)
    .set({ copyCount: sql`${images.copyCount} + 1` })
    .where(and(eq(images.id, id), eq(images.status, "published")));
  return null;
});
