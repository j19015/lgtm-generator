// DELETE /api/uploads/:id  自分の投稿を消す（公開中のものも消せる）。
// 画像は R2 から消すが、行は「deleted」で残す。消すと 1 日の投稿枚数が戻ってしまい、
// 投稿と削除をくり返して Workers AI と Images の無料枠を使い切れるため
import { images, reports } from "@schema";
import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { and, db, eq, ne } from "void/db";
import { forgetImage } from "../../../src/edge-cache";
import { isImageId } from "../../../src/ids";
import { originOf } from "../../../src/present";
import { siteUrl } from "../../../src/site";
import { deleteImageFiles } from "../../../src/thumbs";

export const DELETE = defineHandler(async (c) => {
  const user = requireAuth(c);
  const id = c.req.param("id");
  if (!isImageId(id)) return c.json({ error: "見つかりません" }, 404);
  const row = await db
    .select({ r2Key: images.r2Key })
    .from(images)
    .where(and(eq(images.id, id), eq(images.uploaderId, user.id), ne(images.status, "deleted")))
    .get();
  if (!row) return c.json({ error: "見つかりません" }, 404);
  await deleteImageFiles(row.r2Key);
  await db.delete(reports).where(eq(reports.imageId, id));
  await db.update(images).set({ status: "deleted", r2Key: "", reportCount: 0 }).where(eq(images.id, id));
  // このデータセンターのキャッシュからも消す（ほかは最長1日で消える）
  await forgetImage(id, [siteUrl(), originOf(c.req.url)]);
  return { ok: true };
});
