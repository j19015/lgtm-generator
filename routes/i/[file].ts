// GET /i/:id.webp        画像の配信。R2 は公開せず、ここを通す。
// GET /i/:id.thumb.webp  一覧用の小さな画像（400x250、src/thumbs.ts）。まだ無ければ元の画像を返す
// 公開中のものと、限定公開の確認待ち（src/present.ts の linkShareable）は誰にでも配る。
// それ以外の確認待ちや非公開のものは、投稿者本人と管理者にだけ見せる
import { images } from "@schema";
import { defineHandler } from "void";
import { db, eq } from "void/db";
import { storage } from "void/storage";
import { EDGE_TTL_HEADER } from "../../src/edge-cache";
import { isImageId } from "../../src/ids";
import { thumbKey } from "../../src/thumbs";
import { linkShareable } from "../../src/present";
import { getViewer } from "../../src/viewer";

const UNLISTED_TTL = 60;

export const GET = defineHandler(async (c) => {
  const file = c.req.param("file") ?? "";
  const thumb = file.endsWith(".thumb.webp");
  const id = file.replace(thumb ? /\.thumb\.webp$/ : /\.webp$/, "");
  if (!isImageId(id)) return c.notFound();
  const row = await db
    .select({ r2Key: images.r2Key, status: images.status, aiStatus: images.aiStatus, uploaderId: images.uploaderId })
    .from(images)
    .where(eq(images.id, id))
    .get();
  // 投稿者が消したもの（r2Key が空）は画像が無い。断ったものは R2 から消してあるので下の get で 404 になる
  if (!row?.r2Key) return c.notFound();
  // 確認が済んだリンクだけの画像（unlisted、第2期 U5）も、配り方は公開中と同じにする（隠す・消すときは forgetImage() で消す）。
  // 検索エンジンには載せない
  const isPublic = row.status === "published" || row.status === "unlisted";
  // 限定公開（確認待ち）。確認で見送ったり報告で隠したりしたら、貼った先でも早く消えるよう、
  // データセンターと camo に置くのは 60 秒だけにする（見送り・報告・削除では forgetImage() でも消す）。
  // 毎回 D1 と R2 を読ませないため、まったく置かないことはしない。検索エンジンにも載せない
  const unlisted = !isPublic && linkShareable(row);
  if (!isPublic && !unlisted) {
    const viewer = await getViewer();
    if (!viewer || !(viewer.isAdmin || viewer.id === row.uploaderId)) return c.notFound();
  }

  // If-None-Match（304）は middleware/00.edge-cache.ts で見る。ここで 304 にすると、キャッシュに置く 200 が無くなる
  // GitHub の camo がキャッシュする。隠したときに早めに消えるよう1日にとどめる
  let cacheControl = isPublic ? "public, max-age=86400" : unlisted ? `public, max-age=${UNLISTED_TTL}` : "private, no-store";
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
  if (!isPublic || row.status === "unlisted") headers.set("X-Robots-Tag", "noindex");
  if (unlisted) headers.set(EDGE_TTL_HEADER, String(UNLISTED_TTL));
  return new Response(obj.body, { headers });
});
