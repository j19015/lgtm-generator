// POST /api/images/:id/copy  コピーされた回数を数える（「よく使われている」の並び順と、週間ランキングに使う）。
// 同じ人（IP のソルト付きハッシュ）が同じ画像をコピーしたら、日本時間の 1 日に 1 回だけ数える（第2期 H15）。
// IP そのものは保存しない
import { copyMarks, copySources, copyWeeks, images } from "@schema";
import { defineHandler } from "void";
import { env } from "void/env";
import { and, db, eq, sql } from "void/db";
import { copySource } from "../../../../src/copy-source";
import { clientHash, isImageId } from "../../../../src/ids";
import { jstDay } from "../../../../src/jst";
import { weekOf } from "../../../../src/week";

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
  const now = new Date();
  const day = jstDay(now);
  const who = await clientHash(c.req.header("CF-Connecting-IP"), `${env.HASH_SALT ?? "lgtm-generator"}:copy:${day}`);
  const marked = await db.insert(copyMarks).values({ day, clientHash: who, imageId: id }).onConflictDoNothing().returning();
  if (marked.length === 0) return null;
  // 累計（よく使われている順）と、その週の分（週間ランキング）と、経路ごとの日の分（利用状況）を 1 回の往復で足す
  const source = copySource(c.req.header("Origin"), new URL(c.req.url).origin);
  await db.batch([
    db
      .update(images)
      .set({ copyCount: sql`${images.copyCount} + 1` })
      .where(and(eq(images.id, id), eq(images.status, "published"))),
    db
      .insert(copyWeeks)
      .values({ week: weekOf(now), imageId: id, copies: 1 })
      .onConflictDoUpdate({ target: [copyWeeks.week, copyWeeks.imageId], set: { copies: sql`${copyWeeks.copies} + 1` } }),
    db
      .insert(copySources)
      .values({ day, source, copies: 1 })
      .onConflictDoUpdate({ target: [copySources.day, copySources.source], set: { copies: sql`${copySources.copies} + 1` } }),
  ]);
  return null;
});
