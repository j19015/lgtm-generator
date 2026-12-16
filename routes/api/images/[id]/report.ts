// POST /api/images/:id/report  通報。別々の人から3件集まったら一覧と配信から外す。
// 投稿時の自動チェックで要注意だった画像と、確認前の限定公開の画像は、1 件で外す。
// 通報できるのは、公開中のものと限定公開のもの（src/present.ts の linkShareable）
import { images, reports } from "@schema";
import { defineHandler } from "void";
import { env } from "void/env";
import { and, count, db, eq, gt, inArray, sql } from "void/db";
import { forgetImage } from "../../../../src/edge-cache";
import { clientHash, isImageId } from "../../../../src/ids";
import { linkShareable, originOf } from "../../../../src/present";
import { siteUrl } from "../../../../src/site";

const HIDE_AFTER = 3;
const HIDE_AFTER_FLAGGED = 1;
// 公開中の画像を通報で自動的に隠すのは、サイト全体の通報が 24 時間でこの件数に届くまで。
// IPv6 の /48 を借りれば別人を何万も名乗れるので、まとめて通報して一覧を空にされないようにする。
// 超えた分も記録は残り、管理画面で見られる。ふだんの通報は 1 日数件もない
const AUTO_HIDE_BUDGET_PER_DAY = 20;

export const POST = defineHandler(async (c) => {
  const id = c.req.param("id");
  if (!isImageId(id)) return c.json({ error: "見つかりません" }, 404);
  const exists = await db
    .select({ id: images.id, status: images.status, aiStatus: images.aiStatus })
    .from(images)
    .where(and(eq(images.id, id), inArray(images.status, ["published", "unlisted", "pending"])))
    .get();
  if (!exists || !linkShareable(exists)) return c.json({ error: "見つかりません" }, 404);

  const body = (await c.req.json().catch(() => ({}))) as { reason?: unknown };
  const reason = typeof body.reason === "string" ? body.reason.slice(0, 500) : null;
  const who = await clientHash(c.req.header("CF-Connecting-IP"), env.HASH_SALT ?? "lgtm-generator");

  const inserted = await db.insert(reports).values({ imageId: id, reporterHash: who, reason }).onConflictDoNothing().returning();
  let hideAfter = exists.aiStatus === "flagged" || exists.status === "pending" ? HIDE_AFTER_FLAGGED : HIDE_AFTER;
  if (inserted.length > 0 && exists.status !== "pending") {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const [{ n }] = await db.select({ n: count() }).from(reports).where(gt(reports.createdAt, since));
    if (n > AUTO_HIDE_BUDGET_PER_DAY) {
      console.warn("[report] auto-hide budget exceeded; keeping the image listed until an admin reviews it", { id, reports24h: n });
      hideAfter = Number.MAX_SAFE_INTEGER;
    }
  }
  if (inserted.length > 0) {
    const [after] = await db
      .update(images)
      .set({
        reportCount: sql`${images.reportCount} + 1`,
        status: sql`CASE WHEN ${images.reportCount} + 1 >= ${hideAfter} THEN 'hidden' ELSE ${images.status} END`,
      })
      .where(eq(images.id, id))
      .returning({ status: images.status });
    // 隠れたら、このデータセンターのキャッシュからも消す
    if (after?.status === "hidden") await forgetImage(id, [siteUrl(), originOf(c.req.url)]);
  }
  // 同じ人からの 2 回目は数えない。画面で「すでに受け付けています」と伝えられるよう、そのことを返す
  return { ok: true, duplicate: inserted.length === 0 };
});
