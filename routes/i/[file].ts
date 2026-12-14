// GET /i/:id.webp        画像の配信。R2 は公開せず、ここを通す。
// GET /i/:id.thumb.webp  一覧用の小さな画像（400x250、src/thumbs.ts）。まだ無ければ元の画像を返す
// 公開中のものだけを誰にでも配る。審査待ちや非公開のものは、投稿者本人と管理者にだけ見せる
import { images } from "@schema";
import { defineHandler } from "void";
import { db, eq } from "void/db";
import { storage } from "void/storage";
import { isImageId } from "../../src/ids";
import { thumbKey } from "../../src/thumbs";
import { getViewer } from "../../src/viewer";

export const GET = defineHandler(async (c) => {
  const file = c.req.param("file") ?? "";
  const thumb = file.endsWith(".thumb.webp");
  const id = file.replace(thumb ? /\.thumb\.webp$/ : /\.webp$/, "");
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

  // If-None-Match（304）は middleware/00.edge-cache.ts で見る。ここで 304 にすると、キャッシュに置く 200 が無くなる
  // GitHub の camo がキャッシュする。隠したときに早めに消えるよう1日にとどめる
  let cacheControl = isPublic ? "public, max-age=86400" : "private, no-store";
  let obj = thumb ? await storage.get(thumbKey(row.r2Key)) : null;
  if (thumb && !obj && isPublic) {
    // サムネイルがまだ無い（cron が作る前）。元の画像で代わりにし、キャッシュには置かせない
    cacheControl = "public, no-cache";
  }
  obj ??= await storage.get(row.r2Key);
  if (!obj) return c.notFound();
  const headers = new Headers({
    "Content-Type": "image/webp",
    "Cache-Control": cacheControl,
    ETag: obj.httpEtag,
    "X-Content-Type-Options": "nosniff",
    "Access-Control-Allow-Origin": "*",
  });
  return new Response(obj.body, { headers });
});
