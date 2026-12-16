// POST /api/admin/images/:id  管理者が審査・通報に対応する（{ action }）
//   approve: 公開する（投稿者がギャラリーに出さないことを選んだものは unlisted に。第2期 U5）
//   reject: 断る（画像は消す。reason で理由を残す。第2期 U20） / hide: 隠す / restore: 公開に戻し、通報を数え直す / delete: 消す
//   block / unblock: この画像の投稿者の投稿を止める・止めるのをやめる（第2期 U18）
//   tags: タグを直す（{ action: "tags", tags: ["cat", "cute"] }。src/tags.ts の決まった語だけ）。画像の状態は変えない
import { blockedUploaders, images, reports } from "@schema";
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
import { isRejectReason } from "../../../../src/reject-reasons";
import { setImageTags } from "../../../../src/image-tags";
import { isTag, TAGS } from "../../../../src/tags";

const ACTIONS = ["approve", "reject", "hide", "restore", "delete", "block", "unblock", "tags"] as const;
type Action = (typeof ACTIONS)[number];

export const POST = defineHandler(async (c) => {
  const user = requireAuth(c);
  if (!(await isAdminUser(user.id, { fresh: true }))) throw new HTTPException(403, { message: "管理者だけが使えます" });

  const id = c.req.param("id");
  if (!isImageId(id)) return c.json({ error: "見つかりません" }, 404);
  const body = (await c.req.json().catch(() => null)) as { action?: unknown; reason?: unknown; tags?: unknown } | null;
  const action = body?.action as Action;
  if (!ACTIONS.includes(action)) return c.json({ error: "操作が正しくありません" }, 400);

  const row = await db
    .select({
      r2Key: images.r2Key,
      status: images.status,
      source: images.source,
      reviewedAt: images.reviewedAt,
      listed: images.listed,
      uploaderId: images.uploaderId,
      reportCount: images.reportCount,
    })
    .from(images)
    .where(eq(images.id, id))
    .get();
  if (!row) return c.json({ error: "見つかりません" }, 404);
  // タグを直す。知らない語が 1 つでもあれば断る（黙って捨てると、直したつもりの語が消える）
  if (action === "tags") {
    const tags = body?.tags;
    if (!Array.isArray(tags) || tags.length > TAGS.length || !tags.every(isTag)) return c.json({ error: "タグが正しくありません" }, 400);
    if (row.status === "deleted" || row.status === "rejected") return c.json({ error: "見つかりません" }, 404);
    await setImageTags(id, tags);
    return { ok: true };
  }
  // 投稿者を止める・止めるのをやめる。画像の状態は変えない
  if (action === "block" || action === "unblock") {
    if (!row.uploaderId) return c.json({ error: "投稿者がいない画像です" }, 400);
    if (action === "block") await db.insert(blockedUploaders).values({ userId: row.uploaderId }).onConflictDoNothing();
    else await db.delete(blockedUploaders).where(eq(blockedUploaders.userId, row.uploaderId));
    return { ok: true };
  }
  // 投稿者が消したものは画像が無いので、公開には戻せない
  if (row.status === "deleted") return c.json({ error: "見つかりません" }, 404);
  // 断った・消した画像は R2 から消してあるので、公開に戻すと画像の無いページになる
  // 2 回目の見送り・削除で、最初の理由を上書きしない
  if (row.status === "rejected" && (action === "reject" || action === "delete")) return c.json({ error: "もう見送ってあります" }, 409);
  if (row.status === "rejected" && (action === "approve" || action === "restore")) return c.json({ error: "画像を消してあるので、公開には戻せません" }, 409);
  const now = new Date().toISOString();
  // 確認前（限定公開）の投稿が報告で隠れたもの。restore しても公開には戻さない
  const neverReviewed = row.source === "upload" && !row.reviewedAt;
  // 確認が済んだときの状態。投稿者がギャラリーに出さないことを選んだら unlisted（リンクを知る人だけ）
  const reviewedStatus = row.listed === 0 ? "unlisted" : "published";

  if (action === "reject" || action === "delete") {
    // 断った画像や消した画像は R2 から消す。行は「rejected」で残し、同じ投稿の繰り返しを追えるようにする
    await deleteImageFiles(row.r2Key);
    // 理由は投稿者の「自分の投稿」に出す。公開後に報告を受けて消したものは reported
    const reason = action === "delete" ? (row.reportCount > 0 ? "reported" : "other") : isRejectReason(body?.reason) ? body.reason : "other";
    await db.update(images).set({ status: "rejected", reviewedAt: now, rejectReason: reason }).where(eq(images.id, id));
  } else if (action === "approve") {
    // 報告で隠れた確認前の投稿を、確かめてそのまま公開するときは、報告も数え直す（第2期 U17）
    if (row.status === "hidden") await db.delete(reports).where(eq(reports.imageId, id));
    await db
      .update(images)
      .set({ status: reviewedStatus, reviewedAt: now, rejectReason: null, ...(row.status === "hidden" ? { reportCount: 0 } : {}) })
      .where(eq(images.id, id));
  } else if (action === "hide") {
    // 人が隠したものは報告の欄に出す（題材で隠した印が残っていれば外す）
    await db.update(images).set({ status: "hidden", reviewedAt: now, rejectReason: null }).where(eq(images.id, id));
  } else {
    await db.delete(reports).where(eq(reports.imageId, id));
    // 確認前の投稿は、報告を取り消しても確認待ちに戻すだけにする。
    // 戻すと同時に公開すると、誰も確認していない画像がギャラリーに出てしまう
    await db
      .update(images)
      // 題材で隠したもの（reject-reasons.ts の TOPIC_REASON）を戻すときは、その印も外す
      .set(neverReviewed ? { status: "pending", reportCount: 0, rejectReason: null } : { status: reviewedStatus, reportCount: 0, reviewedAt: now, rejectReason: null })
      .where(eq(images.id, id));
  }
  // 公開をやめた画像は、このデータセンターのキャッシュからも消す（ほかは最長1日で消える）
  if (action !== "approve" && action !== "restore") await forgetImage(id, [siteUrl(), originOf(c.req.url)]);
  // 新しく公開したページを検索エンジンに知らせる（応答は待たせない）
  // ギャラリーに出さないもの（unlisted）は知らせない
  if (reviewedStatus === "published" && (action === "approve" || (action === "restore" && !neverReviewed))) waitUntil(notifyIndexNow([id], originOf(c.req.url)));
  // ナビの審査の件数を数え直させる
  forgetReviewCount();
  return { ok: true };
});
