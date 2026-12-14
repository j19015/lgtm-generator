// GET /i/:id.webp  画像の配信。R2 は公開せず、ここを通す。
// 公開中のものだけを誰にでも配る。審査待ちや非公開のものは、投稿者本人と管理者にだけ見せる
import { images } from "@schema";
import { defineHandler } from "void";
import { db, eq } from "void/db";
import { storage } from "void/storage";
import { isImageId } from "../../src/ids";
import { getViewer } from "../../src/viewer";

export const GET = defineHandler(async (c) => {
  const id = (c.req.param("file") ?? "").replace(/\.webp$/, "");
  if (!isImageId(id)) return c.notFound();
  const row = await db
    .select({ r2Key: images.r2Key, status: images.status, uploaderId: images.uploaderId })
    .from(images)
    .where(eq(images.id, id))
    .get();
  // 投稿者が消したもの（r2Key が空）は画像が無い。断ったものは R2 から消してあるので下の get で 404 になる
  if (!row?.r2Key) return c.notFound();
  const isPublic = row.status === "published";
  if (!isPublic) {
    const viewer = await getViewer();
    if (!viewer || !(viewer.isAdmin || viewer.id === row.uploaderId)) return c.notFound();
  }

  const etag = c.req.header("If-None-Match");
  const obj = await storage.get(row.r2Key);
  if (!obj) return c.notFound();
  const headers = new Headers({
    "Content-Type": "image/webp",
    // GitHub の camo がキャッシュする。隠したときに早めに消えるよう1日にとどめる
    "Cache-Control": isPublic ? "public, max-age=86400" : "private, no-store",
    ETag: obj.httpEtag,
    "X-Content-Type-Options": "nosniff",
    "Access-Control-Allow-Origin": "*",
  });
  if (etag && etag === obj.httpEtag) return new Response(null, { status: 304, headers });
  return new Response(obj.body, { headers });
});
