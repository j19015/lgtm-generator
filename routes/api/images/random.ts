// GET /api/images/random  公開中の画像から1枚（Chrome 拡張の「おまかせ」用）
import { images } from "@schema";
import { defineHandler } from "void";
import { db, eq, sql } from "void/db";
import { originOf, present } from "../../../src/present";

export const GET = defineHandler(async (c) => {
  // 404 もほかのサイトから読めるよう、先に付ける（/docs/api）
  c.header("Access-Control-Allow-Origin", "*");
  const row = await db.select().from(images).where(eq(images.status, "published")).orderBy(sql`RANDOM()`).limit(1).get();
  if (!row) return c.json({ error: "まだ画像がありません" }, 404);
  c.header("Cache-Control", "no-store");
  return { image: present(row, originOf(c.req.url)) };
});
