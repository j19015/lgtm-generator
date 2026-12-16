// GET  /api/uploads  自分の投稿（審査中のものも含む）
// POST /api/uploads  画像を投稿する（multipart: file, caption, agree, listed）。審査のあとで公開される
import { images } from "@schema";
import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { and, count, db, desc, eq, gt, ne } from "void/db";
import { isCaption } from "../../../src/captions";
import { createFromUpload, GenerateError, UPLOAD_MAX_BYTES } from "../../../src/lgtm";
import { originOf, presentOwn } from "../../../src/present";
import { TERMS_VERSION } from "../../../src/terms";
import { LANG_HEADER, apiText, requestLang } from "../../../src/locale";
import { MAX_PENDING, UPLOADS_PER_DAY, uploadQuota } from "../../../src/upload-quota";
import { jstDateTime } from "../../../src/jst";

// 全員あわせて 24 時間に受け付ける枚数。Workers AI（1 日 10,000 ニューロン）と Images の無料枠に収めるため。
// 数えてから保存するまでの間に同時に来たぶんは少し超えうる（IP ごとの制限があるので数枚）
const UPLOADS_PER_DAY_ALL = 50;

export const GET = defineHandler(async (c) => {
  const user = requireAuth(c);
  const rows = await db
    .select()
    .from(images)
    .where(and(eq(images.uploaderId, user.id), ne(images.status, "deleted")))
    .orderBy(desc(images.createdAt))
    .limit(200);
  const origin = originOf(c.req.url);
  c.header("Cache-Control", "no-store");
  return { images: rows.map((r) => presentOwn(r, origin)) };
});

export const POST = defineHandler(async (c) => {
  const user = requireAuth(c);
  const lang = requestLang(c.req.header(LANG_HEADER));
  const t = apiText(lang);
  // 中身を読む前に大きさで断る（multipart の余白のぶん、画像の上限より少し大きく見る）。
  // 大きさの無い送り方（chunked）は、全部を読み込むまで分からないので受けない。ブラウザの fetch は必ず付ける
  const length = Number(c.req.header("Content-Length"));
  if (!Number.isFinite(length) || length <= 0) return c.json({ error: t("送信できませんでした", "Couldn’t send the image") }, 411);
  if (length > UPLOAD_MAX_BYTES + 64 * 1024) return c.json({ error: t("画像は 8MB までです", "Images must be 8 MB or smaller") }, 413);
  // 上限と、投稿を止めた人かは、本文（最大 8MB）を読む前に確かめる（第2期 U7・U18）
  const quota = await uploadQuota(user.id);
  if (quota.blocked) return c.json({ error: t("このアカウントからの投稿は受け付けていません", "Uploads from this account aren’t accepted") }, 403);
  if (quota.remaining === 0) {
    const at = quota.nextAt ? jstDateTime(quota.nextAt).slice(5) : null;
    return c.json(
      {
        error: t(
          `投稿は 24 時間に ${UPLOADS_PER_DAY} 枚までです。${at ? `${at} ごろからまた投稿できます` : "少し時間をおいてください"}`,
          `You can upload up to ${UPLOADS_PER_DAY} images in 24 hours. ${at ? `You can upload again around ${at} (JST)` : "Please wait a while"}`,
        ),
      },
      429,
    );
  }
  if (quota.pendingFull) {
    return c.json({ error: t(`確認待ちの画像が ${MAX_PENDING} 枚あるため、確認が進むまでお待ちください`, `You have ${MAX_PENDING} images waiting for review. Please wait until they’re reviewed`) }, 429);
  }
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const [{ n: all }] = await db
    .select({ n: count() })
    .from(images)
    .where(and(eq(images.source, "upload"), gt(images.createdAt, since)));
  if (all >= UPLOADS_PER_DAY_ALL) {
    return c.json({ error: t("今日は投稿が多いため、受付を止めています。明日また投稿してください", "We’ve had many uploads today, so uploads are paused. Try again tomorrow") }, 429);
  }

  const form = await c.req.formData().catch(() => null);
  if (!form) return c.json({ error: t("送信できませんでした", "Couldn’t send the image") }, 400);
  const file = form.get("file");
  const caption = form.get("caption");
  if (!(file instanceof File)) return c.json({ error: t("画像を選んでください", "Choose an image") }, 400);
  if (!isCaption(caption)) return c.json({ error: t("文字を選んでください", "Choose a caption") }, 400);
  const agree = form.get("agree");
  if (!agree) return c.json({ error: t("利用規約への同意が必要です", "You need to agree to the terms") }, 400);
  // 画面を開いたあとに規約が新しくなった（古い版に同意して送ってきた）とき。
  // 今の版を返し、画面は画像を残したまま同意のチェックだけを外す（読み込み直させない。第2期 U8）
  if (agree !== TERMS_VERSION) {
    return c.json(
      {
        error: t("利用規約が新しくなりました。読んでから、もう一度チェックしてください", "The terms have changed. Read them and check the box again"),
        code: "terms-changed",
        termsVersion: TERMS_VERSION,
      },
      409,
    );
  }
  // ギャラリーに出すか（第2期 U5）。送られなければ出す
  const listed = form.get("listed") !== "0";
  // 本文を受け取るあいだに、同じ人が並べて送ったぶんで上限を超えていないか、作る直前にもう一度数える
  // （前の確かめは、大きな本文を読ませないための早い断り。並べて送られると全部が通るため）
  const again = await uploadQuota(user.id);
  if (again.remaining === 0 || again.pendingFull || again.blocked) {
    return c.json({ error: t(`投稿は 24 時間に ${UPLOADS_PER_DAY} 枚までです。少し時間をおいてください`, `You can upload up to ${UPLOADS_PER_DAY} images in 24 hours. Please wait a while`) }, 429);
  }

  try {
    const { id } = await createFromUpload({
      file,
      caption,
      uploaderId: user.id,
      uploaderName: user.name,
      termsVersion: TERMS_VERSION,
      listed,
      origin: originOf(c.req.url),
    });
    const row = await db.select().from(images).where(eq(images.id, id)).get();
    return c.json({ image: presentOwn(row!, originOf(c.req.url)) }, 201);
  } catch (err) {
    if (err instanceof GenerateError) return c.json({ error: err.text(lang) }, err.status as 400);
    console.error("[upload] failed", err instanceof Error ? err.message : err);
    return c.json({ error: t("画像を作れませんでした。少し時間をおいて、もう一度お試しください。続くときは別の画像で試してください", "Couldn’t make the image. Wait a moment and try again. If it keeps failing, try another image") }, 500);
  }
});

