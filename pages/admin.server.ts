import { blockedUploaders, images, reports } from "@schema";
import { HTTPException } from "hono/http-exception";
import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";
import { and, asc, count, db, desc, eq, gt, inArray, isNull, ne, or, sql } from "void/db";
import type { Moderation } from "../src/moderation-labels";
import { originOf, presentOwn } from "../src/present";
import { TOPIC_REASON } from "../src/reject-reasons";
import { isAdminUser } from "../src/viewer";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  // ログインしていない人にも、管理者でない人にも、ページがあることを見せない（どちらも 404。黙って / へ飛ばさない）
  const user = getUser();
  if (!user || !(await isAdminUser(user.id))) throw new HTTPException(404, { message: "見つかりません" });

  const origin = originOf(c.req.url);
  // 自動チェックで要注意・失敗だったものを先に出す
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  // 互いに関係しない読み取りは同時に投げる
  // 一覧は 100 件で切るので、見出しには全体の件数も出す（第2期 U25）
  // 題材で自動的に隠したもの（TOPIC_REASON）は報告とは別の欄に出す。報告の欄とナビの件数には入れない
  const topicWhere = and(eq(images.status, "hidden"), eq(images.rejectReason, TOPIC_REASON));
  const flaggedWhere = or(
    and(eq(images.status, "hidden"), or(isNull(images.rejectReason), ne(images.rejectReason, TOPIC_REASON))),
    and(inArray(images.status, ["published", "unlisted"]), gt(images.reportCount, 0)),
  );
  const [pending, [{ n: autoBlocked }], flagged, [{ n: pendingTotal }], [{ n: flaggedTotal }], topic] = await Promise.all([
    db
      .select()
      .from(images)
      .where(eq(images.status, "pending"))
      .orderBy(sql`CASE ${images.aiStatus} WHEN 'flagged' THEN 0 WHEN 'error' THEN 1 ELSE 2 END`, asc(images.createdAt))
      .limit(100),
    db
      .select({ n: count() })
      .from(images)
      .where(and(eq(images.aiStatus, "blocked"), gt(images.createdAt, weekAgo))),
    // 非公開になったものと、公開中でも報告が来ているもの
    db
      .select()
      .from(images)
      .where(flaggedWhere)
      .orderBy(desc(images.reportCount), desc(images.createdAt))
      .limit(100),
    db.select({ n: count() }).from(images).where(eq(images.status, "pending")),
    db.select({ n: count() }).from(images).where(flaggedWhere),
    db.select().from(images).where(topicWhere).orderBy(desc(images.createdAt)).limit(100),
  ]);
  const reasons = flagged.length
    ? await db
        .select({ imageId: reports.imageId, reason: reports.reason, createdAt: reports.createdAt })
        .from(reports)
        .where(inArray(reports.imageId, flagged.map((f) => f.id)))
        .orderBy(desc(reports.createdAt))
    : [];
  // 投稿者ごとの、これまでの扱い（公開・見送りの数）と、投稿を止めているか（第2期 U18）。
  // 読むのは一覧に出ている投稿者の行だけ（images_uploader の索引）
  const uploaderIds = [...new Set([...pending, ...flagged].map((r) => r.uploaderId).filter((x): x is string => !!x))];
  const [history, blocked] = uploaderIds.length
    ? await Promise.all([
        db
          .select({ uploaderId: images.uploaderId, status: images.status, n: count() })
          .from(images)
          .where(inArray(images.uploaderId, uploaderIds))
          .groupBy(images.uploaderId, images.status),
        db.select({ userId: blockedUploaders.userId }).from(blockedUploaders).where(inArray(blockedUploaders.userId, uploaderIds)),
      ])
    : [[], []];
  const blockedSet = new Set(blocked.map((b) => b.userId));
  const uploaderOf = (id: string | null) => {
    if (!id) return null;
    const rows = history.filter((h) => h.uploaderId === id);
    const n = (...st: string[]) => rows.filter((h) => st.includes(h.status)).reduce((a, h) => a + h.n, 0);
    return { published: n("published", "unlisted"), rejected: n("rejected"), blocked: blockedSet.has(id) };
  };
  return {
    topic: topic.map((r) => ({ ...presentOwn(r, origin), sourceTitle: r.sourceTitle })),
    autoBlocked,
    pendingTotal,
    flaggedTotal,
    pending: pending.map((r) => ({ ...presentOwn(r, origin), uploaderName: r.uploaderName, uploaderStats: uploaderOf(r.uploaderId), uploaderId: r.uploaderId, listed: r.listed !== 0, source: r.source, ai: parseAi(r.aiResult) })),
    flagged: flagged.map((r) => ({
      ...presentOwn(r, origin),
      uploaderName: r.uploaderName,
      uploaderStats: uploaderOf(r.uploaderId), uploaderId: r.uploaderId, listed: r.listed !== 0,
      source: r.source,
      ai: parseAi(r.aiResult),
      // 確認前（限定公開）のまま報告で隠れた投稿。戻すときは公開せず確認待ちに戻す
      neverReviewed: r.source === "upload" && !r.reviewedAt,
      reasons: reasons.filter((x) => x.imageId === r.id && x.reason).map((x) => x.reason as string),
    })),
  };
});

function parseAi(raw: string | null): Moderation | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Moderation;
  } catch {
    return null;
  }
}

export const head = defineHead(() => ({
  title: "審査",
  titleTemplate: "%s — lgtmkit",
  meta: [{ name: "robots", content: "noindex" }],
}));
