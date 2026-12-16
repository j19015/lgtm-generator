// DELETE /api/uploads/:id  自分の投稿を消す（公開中のものも消せる）。
// 画像は R2 から消すが、行は「deleted」で残す。消すと 1 日の投稿枚数が戻ってしまい、
// 投稿と削除をくり返して Workers AI と Images の無料枠を使い切れるため
import { images, reports } from "@schema";
import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { and, db, desc, eq, ne } from "void/db";
import { forgetImage } from "../../../src/edge-cache";
import { isImageId } from "../../../src/ids";
import { LANG_HEADER, apiText } from "../../../src/locale";
import { originOf } from "../../../src/present";
import { siteUrl } from "../../../src/site";
import { deleteImageFiles } from "../../../src/thumbs";

export const DELETE = defineHandler(async (c) => {
  const user = requireAuth(c);
  const t = apiText(c.req.header(LANG_HEADER));
  const id = c.req.param("id");
  if (!isImageId(id)) return c.json({ error: t("見つかりません", "Not found") }, 404);
  const row = await db
    .select({ r2Key: images.r2Key, status: images.status, reportCount: images.reportCount, reviewedAt: images.reviewedAt })
    .from(images)
    .where(and(eq(images.id, id), eq(images.uploaderId, user.id), ne(images.status, "deleted")))
    .get();
  if (!row) return c.json({ error: t("見つかりません", "Not found") }, 404);
  // 通報で隠れた画像は、管理者が確かめるまで消せない（画像と通報が証拠として要る。公開からは外れている）。
  // 確かめた後（最後の通報より後に reviewedAt がある）なら消せる
  if (row.status === "hidden" && row.reportCount > 0 && (await reviewPending(id, row.reviewedAt))) {
    return c.json({ error: t("通報を確かめているあいだは消せません。確認が済むまでお待ちください", "You can’t delete this while we review a report about it. Please wait until the review is done") }, 409);
  }
  await deleteImageFiles(row.r2Key);
  await db.delete(reports).where(eq(reports.imageId, id));
  await db.update(images).set({ status: "deleted", r2Key: "", reportCount: 0 }).where(eq(images.id, id));
  // このデータセンターのキャッシュからも消す（ほかは最長1日で消える）
  await forgetImage(id, [siteUrl(), originOf(c.req.url)]);
  return { ok: true };
});

async function reviewPending(id: string, reviewedAt: string | null): Promise<boolean> {
  if (!reviewedAt) return true;
  const latest = await db
    .select({ at: reports.createdAt })
    .from(reports)
    .where(eq(reports.imageId, id))
    .orderBy(desc(reports.createdAt))
    .limit(1)
    .get();
  return !!latest && latest.at > reviewedAt;
}
