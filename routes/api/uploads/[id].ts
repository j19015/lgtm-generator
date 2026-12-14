// DELETE /api/uploads/:id  自分の投稿を消す（公開中のものも消せる）
import { images, reports } from "@schema";
import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { and, db, eq } from "void/db";
import { storage } from "void/storage";
import { forgetImage } from "../../../src/edge-cache";
import { isImageId } from "../../../src/ids";
import { originOf } from "../../../src/present";
import { siteUrl } from "../../../src/site";

export const DELETE = defineHandler(async (c) => {
  const user = requireAuth(c);
  const id = c.req.param("id");
  if (!isImageId(id)) return c.json({ error: "見つかりません" }, 404);
  const row = await db
    .select({ r2Key: images.r2Key })
    .from(images)
    .where(and(eq(images.id, id), eq(images.uploaderId, user.id)))
    .get();
  if (!row) return c.json({ error: "見つかりません" }, 404);
  if (row.r2Key) await storage.delete(row.r2Key);
  await db.delete(reports).where(eq(reports.imageId, id));
  await db.delete(images).where(eq(images.id, id));
  // このデータセンターのキャッシュからも消す（ほかは最長1日で消える）
  await forgetImage(id, [siteUrl(), originOf(c.req.url)]);
  return { ok: true };
});
