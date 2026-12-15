// POST /api/admin/images/:id  管理者が審査・通報に対応する（{ action }）
//   approve: 公開する / reject: 断る（画像は消す） / hide: 隠す / restore: 公開に戻し、通報を数え直す / delete: 消す
import { images, reports } from "@schema";
import { HTTPException } from "hono/http-exception";
import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { db, eq } from "void/db";
import { waitUntil } from "cloudflare:workers";
import { forgetImage } from "../../../../src/edge-cache";
import { notifyIndexNow } from "../../../../src/indexnow";
import { isImageId } from "../../../../src/ids";
import { originOf } from "../../../../src/present";
import { siteUrl } from "../../../../src/site";
import { deleteImageFiles } from "../../../../src/thumbs";
import { forgetReviewCount, isAdminUser } from "../../../../src/viewer";

const ACTIONS = ["approve", "reject", "hide", "restore", "delete"] as const;
type Action = (typeof ACTIONS)[number];

export const POST = defineHandler(async (c) => {
  const user = requireAuth(c);
  if (!(await isAdminUser(user.id, { fresh: true }))) throw new HTTPException(403, { message: "管理者だけが使えます" });

  const id = c.req.param("id");
  if (!isImageId(id)) return c.json({ error: "見つかりません" }, 404);
  const body = (await c.req.json().catch(() => null)) as { action?: unknown } | null;
  const action = body?.action as Action;
  if (!ACTIONS.includes(action)) return c.json({ error: "操作が正しくありません" }, 400);

  const row = await db.select({ r2Key: images.r2Key, status: images.status, source: images.source, reviewedAt: images.reviewedAt }).from(images).where(eq(images.id, id)).get();
  // 投稿者が消したものは画像が無いので、公開には戻せない
  if (!row || row.status === "deleted") return c.json({ error: "見つかりません" }, 404);
  // 断った・消した画像は R2 から消してあるので、公開に戻すと画像の無いページになる
  if (row.status === "rejected" && (action === "approve" || action === "restore")) return c.json({ error: "画像を消してあるので、公開には戻せません" }, 409);
  const now = new Date().toISOString();
  // 確認前（限定公開）の投稿が報告で隠れたもの。restore しても公開には戻さない
  const neverReviewed = row.source === "upload" && !row.reviewedAt;

  if (action === "reject" || action === "delete") {
    // 断った画像や消した画像は R2 から消す。行は「rejected」で残し、同じ投稿の繰り返しを追えるようにする
    await deleteImageFiles(row.r2Key);
    await db.update(images).set({ status: "rejected", reviewedAt: now }).where(eq(images.id, id));
  } else if (action === "approve") {
    await db.update(images).set({ status: "published", reviewedAt: now }).where(eq(images.id, id));
  } else if (action === "hide") {
    await db.update(images).set({ status: "hidden", reviewedAt: now }).where(eq(images.id, id));
  } else {
    await db.delete(reports).where(eq(reports.imageId, id));
    // 確認前の投稿は、報告を取り消しても確認待ちに戻すだけにする。
    // 戻すと同時に公開すると、誰も確認していない画像がギャラリーに出てしまう
    await db
      .update(images)
      .set(neverReviewed ? { status: "pending", reportCount: 0 } : { status: "published", reportCount: 0, reviewedAt: now })
      .where(eq(images.id, id));
  }
  // 公開をやめた画像は、このデータセンターのキャッシュからも消す（ほかは最長1日で消える）
  if (action !== "approve" && action !== "restore") await forgetImage(id, [siteUrl(), originOf(c.req.url)]);
  // 新しく公開したページを検索エンジンに知らせる（応答は待たせない）
  if (action === "approve" || (action === "restore" && !neverReviewed)) waitUntil(notifyIndexNow([id], originOf(c.req.url)));
  // ナビの審査の件数を数え直させる
  forgetReviewCount();
  return { ok: true };
});
