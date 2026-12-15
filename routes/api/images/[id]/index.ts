// GET /api/images/:id
import { images } from "@schema";
import { defineHandler } from "void";
import { and, db, eq } from "void/db";
import { isImageId } from "../../../../src/ids";
import { originOf, present } from "../../../../src/present";

export const GET = defineHandler(async (c) => {
  // 404 もほかのサイトから読めるよう、先に付ける（/docs/api）
  c.header("Access-Control-Allow-Origin", "*");
  const id = c.req.param("id");
  if (!isImageId(id)) return c.json({ error: "見つかりません" }, 404);
  const row = await db.select().from(images).where(and(eq(images.id, id), eq(images.status, "published"))).get();
  if (!row) return c.json({ error: "見つかりません" }, 404);
  // c.json() で返す（素のオブジェクトだと c.header() の CORS が消える）
  return c.json({ image: present(row, originOf(c.req.url)) });
});
