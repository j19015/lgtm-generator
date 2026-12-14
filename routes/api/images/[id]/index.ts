// GET /api/images/:id
import { images } from "@schema";
import { defineHandler } from "void";
import { and, db, eq } from "void/db";
import { isImageId } from "../../../../src/ids";
import { originOf, present } from "../../../../src/present";

export const GET = defineHandler(async (c) => {
  const id = c.req.param("id");
  if (!isImageId(id)) return c.json({ error: "見つかりません" }, 404);
  const row = await db.select().from(images).where(and(eq(images.id, id), eq(images.status, "published"))).get();
  if (!row) return c.json({ error: "見つかりません" }, 404);
  c.header("Access-Control-Allow-Origin", "*");
  return { image: present(row, originOf(c.req.url)) };
});
