// POST /api/images/:id/copy  コピーされた回数を数える（「よく使われている」の並び順に使う）
import { images } from "@schema";
import { defineHandler } from "void";
import { and, db, eq, sql } from "void/db";
import { isImageId } from "../../../../src/ids";

export const POST = defineHandler(async (c) => {
  const id = c.req.param("id");
  if (!isImageId(id)) return null;
  await db
    .update(images)
    .set({ copyCount: sql`${images.copyCount} + 1` })
    .where(and(eq(images.id, id), eq(images.status, "published")));
  return null;
});
