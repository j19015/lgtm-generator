// GET  /api/images  一覧（?sort=new|popular|random&seed=123&page=1&q=cat&caption=lgtm&tag=cat。seed は random のときだけ使う）
//      仕様は /docs/api（pages/docs/api.tsx）
// POST /api/images  Wikimedia Commons の写真から LGTM を作る（{ photoId, caption }）
import { images } from "@schema";
import { defineHandler } from "void";
import { env } from "void/env";
import { and, count, db, eq, gt, ne } from "void/db";
import { parseFilter } from "../../../src/filter";
import { whereFor } from "../../../src/gallery";
import { isCaption } from "../../../src/captions";
import { clientHash } from "../../../src/ids";
import { createFromPhoto, GenerateError } from "../../../src/lgtm";
import { LANG_HEADER, apiText, requestLang } from "../../../src/locale";
import { orderFor, parseSeed, parseSort } from "../../../src/order";
import { isPhotoId } from "../../../src/photos";
import { originOf, present } from "../../../src/present";

const PAGE_SIZE = 24;
// 1人（IP のハッシュ）あたり1時間に作れる枚数
const CREATES_PER_HOUR = 20;
// 全員あわせて 24 時間に新しく作れる枚数（自動で集める cron は除く）。
// Images の無料枠（月 5,000 変換）を使い切って、cron や投稿まで止まらないようにするため。
// 30 日で 2,400 枚。cron（最初の約 300 枚と毎日 8 枚）と投稿（1 日 50 枚まで）を足しても枠に収まる。
// 数えてから保存するまでの間に同時に来たぶんは少し超えうる（IP ごとの制限があるので数枚）
const NEW_PER_DAY = 80;

export const GET = defineHandler(async (c) => {
  // 公開中の画像は誰が読んでもよい。ほかのサイトや道具からも呼べるようにする（Cookie は送らせない）。
  // エラーでも読めるよう、先に付ける
  c.header("Access-Control-Allow-Origin", "*");
  const sort = parseSort(c.req.query("sort"));
  const seed = sort === "random" ? parseSeed(c.req.query("seed")) : null;
  const page = Math.min(500, Math.max(1, Number.parseInt(c.req.query("page") ?? "1", 10) || 1));
  const rows = await db
    .select()
    .from(images)
    .where(whereFor(parseFilter(c.req.query("q"), c.req.query("caption"), c.req.query("tag"))))
    .orderBy(...orderFor(sort, seed ?? 1))
    .limit(PAGE_SIZE + 1)
    .offset((page - 1) * PAGE_SIZE);
  const origin = originOf(c.req.url);
  // c.json() で返す。素のオブジェクトを返すと Void が Response.json で作り直し、上の CORS が消える
  return c.json({
    images: rows.slice(0, PAGE_SIZE).map((r) => present(r, origin)),
    nextPage: rows.length > PAGE_SIZE ? page + 1 : null,
    seed,
  });
});

export const POST = defineHandler(async (c) => {
  const lang = requestLang(c.req.header(LANG_HEADER));
  const t = apiText(lang);
  const body = (await c.req.json().catch(() => null)) as { photoId?: unknown; caption?: unknown } | null;
  if (!body || !isPhotoId(body.photoId)) return c.json({ error: t("画像を選んでください", "Choose a photo") }, 400);
  if (!isCaption(body.caption)) return c.json({ error: t("文字を選んでください", "Choose a caption") }, 400);

  const who = await clientHash(c.req.header("CF-Connecting-IP"), env.HASH_SALT ?? "lgtm-generator");
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const [{ n }] = await db
    .select({ n: count() })
    .from(images)
    .where(and(eq(images.createdBy, who), gt(images.createdAt, since)));
  if (n >= CREATES_PER_HOUR) {
    return c.json({ error: t(`1時間に作れるのは ${CREATES_PER_HOUR} 枚までです。少し時間をおいてから、もう一度お試しください`, `You can make up to ${CREATES_PER_HOUR} images an hour. Wait a while and try again`) }, 429);
  }

  try {
    const created = await createFromPhoto({
      photoId: body.photoId,
      caption: body.caption,
      createdBy: who,
      origin: originOf(c.req.url),
      moderate: true,
      canCreate: async () => {
        const day = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
        const [{ n: made }] = await db
          .select({ n: count() })
          .from(images)
          .where(and(eq(images.source, "wikimedia"), ne(images.createdBy, "cron"), gt(images.createdAt, day)));
        return made < NEW_PER_DAY;
      },
    });
    const row = await db.select().from(images).where(eq(images.id, created.id)).get();
    return c.json({ image: present(row!, originOf(c.req.url)), existed: created.existed }, created.existed ? 200 : 201);
  } catch (err) {
    if (err instanceof GenerateError) return c.json({ error: err.text(lang) }, err.status as 400);
    console.error("[lgtm] create failed", err instanceof Error ? err.message : err);
    return c.json({ error: t("画像を作れませんでした。別の写真で試してください", "Couldn’t make the image. Try another photo") }, 500);
  }
});
