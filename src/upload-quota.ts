// 投稿の上限（1 人あたり 24 時間に 10 枚・確認待ち 20 枚）と、投稿を止めた人の判定。
// 投稿の API（routes/api/uploads/index.ts）と投稿の画面（pages/upload.server.ts）で同じ数え方を使う（第2期 U7・U18）。
// 読むのは本人の投稿の行だけ（images_uploader の索引）
import { blockedUploaders, images } from "@schema";
import { and, asc, count, db, eq, gt } from "void/db";

export const UPLOADS_PER_DAY = 10;
export const MAX_PENDING = 20;
const DAY_MS = 24 * 60 * 60 * 1000;

export type UploadQuota = {
  // この 24 時間にあと何枚送れるか（消した投稿と、自動チェックで断られた投稿も数える）
  remaining: number;
  // 上限に届いているとき、次に送れるようになる時刻（いちばん古い投稿から 24 時間後）
  nextAt: string | null;
  // 確認待ちが上限に届いている
  pendingFull: boolean;
  // 管理者が投稿を止めた人
  blocked: boolean;
};

export async function uploadQuota(userId: string, now = Date.now()): Promise<UploadQuota> {
  const since = new Date(now - DAY_MS).toISOString();
  const [recent, [{ n: pending }], blocked] = await Promise.all([
    db
      .select({ createdAt: images.createdAt })
      .from(images)
      .where(and(eq(images.uploaderId, userId), gt(images.createdAt, since)))
      .orderBy(asc(images.createdAt))
      .limit(UPLOADS_PER_DAY),
    db
      .select({ n: count() })
      .from(images)
      .where(and(eq(images.uploaderId, userId), eq(images.status, "pending"))),
    db.select({ userId: blockedUploaders.userId }).from(blockedUploaders).where(eq(blockedUploaders.userId, userId)).get(),
  ]);
  const remaining = Math.max(0, UPLOADS_PER_DAY - recent.length);
  const nextAt = remaining === 0 && recent[0] ? new Date(new Date(recent[0].createdAt).getTime() + DAY_MS).toISOString() : null;
  return { remaining, nextAt, pendingFull: pending >= MAX_PENDING, blocked: !!blocked };
}
