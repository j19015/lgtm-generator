// Wikimedia Commons から写真を選び、LGTM を自動で作る。ギャラリーを選べる量と種類に保つためのもの。
//
// - 公開中が TARGET 枚に届くまでは、毎時 BACKFILL_PER_RUN 枚ずつ作る（約 5 日で届く）
// - 届いた後は、毎日 04:00（日本時間）に DAILY 枚だけ足す
// Images の無料枠は月 5,000 変換。1 枚に 2 回（文字入れとサムネイル）使うので、
// TARGET までの約 1,000 枚で約 2,000 回、その後は毎日 16 回（月 500 回ほど）。
//
// 写真は Commons の Featured pictures・Quality images（審査を通った写真）のカテゴリから取る。
// 2026-12-14: 最初は全文検索で集めていたが、Commons の検索は混むと失敗し、9 時間で 20 枚しか作れなかった。
// カテゴリの一覧は検索を使わないので安定する。猫と犬だけは合うカテゴリが無いので検索も残す。
import { env } from "cloudflare:workers";
import { copyMarks, images } from "@schema";
import { and, count, db, eq, gte, inArray, lt } from "void/db";
import { defineScheduled } from "void";
import type { Caption } from "../src/captions";
import { notifyIndexNow } from "../src/indexnow";
import { jstDay } from "../src/jst";
import { createFromPhoto } from "../src/lgtm";
import { categoryPhotos, type PhotoResult, searchPhotos } from "../src/photos";
import { fillMissingThumbs } from "../src/thumbs";
import { fillMissingTags } from "../src/image-tags";

export const cron = "0 * * * *";

const TARGET = 1000;
const BACKFILL_PER_RUN = 8;
const DAILY = 8;
const DAILY_HOUR_UTC = 19; // 04:00 JST
// 1 回の実行で見る取得元の数の上限（Workers のサブリクエスト数に収めるため）
const MAX_LOOKUPS = 6;

// 取得元。題材が偏らないよう、毎時ずらしながら順に見る。
// 人が主役の写真（肖像権）が多いカテゴリ（People、Sports など）は入れない。
type Source = { category: string } | { search: string };
const SOURCES: Source[] = [
  { category: "Category:Featured pictures of mammals" },
  { category: "Category:Commons featured widescreen desktop backgrounds" },
  { search: "Felis catus" },
  { category: "Category:Featured pictures of birds" },
  { category: "Category:Featured pictures of astronomy" },
  { search: "puppy" },
  { category: "Category:Featured pictures of food" },
  { category: "Category:Quality images of nature" },
  { search: "kitten" },
  { category: "Category:Featured pictures of birds in flight" },
  { category: "Category:Featured pictures of space exploration" },
  { search: "Canis lupus familiaris" },
  { category: "Category:Quality images of astronomy" },
  { category: "Category:Featured pictures of reptiles" },
  { category: "Category:Featured pictures of fish" },
  { category: "Category:Featured pictures of plants" },
  { category: "Category:Featured pictures of fungi" },
  { category: "Category:Featured pictures of landscapes" },
];

// カテゴリのどこから見るか。ファイル名の頭の 1 文字をでたらめに選ぶ（数字で始まる名前も多いので数字も入れる）
const PREFIXES = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function randomFrom(): string {
  return PREFIXES[Math.floor(Math.random() * PREFIXES.length)];
}

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function label(source: Source): string {
  return "category" in source ? source.category : `search:${source.search}`;
}

// LGTM を多めに、ほかの文字も時々混ぜる
const CAPTION_CYCLE: Caption[] = ["LGTM", "LGTM", "LGTM!", "LGTM", "SHIP IT", "LGTM!!", "LGTM", "APPROVED"];

export default defineScheduled(async (controller) => {
  const time = controller.scheduledTime;
  // サムネイルの無い画像（サムネイルを作るようにする前の画像など）に、毎時 20 枚まで作る
  const thumbs = await fillMissingThumbs(20).catch((err) => {
    console.error("[cron] thumbs failed", err);
    return 0;
  });
  if (thumbs > 0) console.log(`[cron] made ${thumbs} thumbnails`);
  // タグをまだ決めていない画像（タグを入れる前の画像や、作ったときに決められなかったもの）に、毎時 100 枚まで付ける。
  // Commons への問い合わせは 10 枚ずつ最大 10 回（Workers Paid のサブリクエストの上限 1,000 に十分収まる）。
  // タグを入れたときの約 200 枚は 2〜3 時間で付け終わり、その後は作ったときに付けそこねたものだけになる
  const tagged = await fillTagsUpTo(100).catch((err) => {
    console.error("[cron] tags failed", err);
    return 0;
  });
  if (tagged > 0) console.log(`[cron] tagged ${tagged} images`);
  // この 1 時間に公開された画像（作成の API と、前回のこの cron で作ったもの）を検索エンジンに知らせる。
  // 審査で公開した投稿は、審査の API（routes/api/admin/images/[id].ts）がその場で送る
  await announceNewImages(time).catch((err) => console.error("[cron] indexnow failed", err));
  // コピーを数えた印（1 日 1 回の判定用）は、前日の分まであれば足りる。それより古い行を消す（第2期 H15）。
  // 日付は索引の頭なので、読むのは消す行だけ
  await db
    .delete(copyMarks)
    .where(lt(copyMarks.day, jstDay(new Date(time - 2 * 24 * 60 * 60 * 1000))))
    .catch((err) => console.error("[cron] copy marks cleanup failed", err));
  const hour = new Date(time).getUTCHours();
  const published = await db.select({ n: count() }).from(images).where(eq(images.status, "published")).get();
  const backfill = (published?.n ?? 0) < TARGET;
  if (!backfill && hour !== DAILY_HOUR_UTC) return;
  const want = backfill ? BACKFILL_PER_RUN : DAILY;

  const origin = (env as unknown as { SITE_URL: string }).SITE_URL;
  const run = Math.floor(time / 3_600_000);
  // 毎日 1 回の実行は同じ時刻なので、時間で回すと同じ取得元ばかりになる。日で回す
  const slot = backfill ? run : Math.floor(run / 24);
  let made = 0;
  for (let i = 0; i < MAX_LOOKUPS && made < want; i++) {
    const source = SOURCES[(slot * MAX_LOOKUPS + i) % SOURCES.length];
    let results: PhotoResult[];
    try {
      results =
        "category" in source
          ? await categoryPhotos(source.category, randomFrom())
          : (await searchPhotos(source.search, 1 + (Math.floor(slot / 3) % 3), { qualityOnly: true })).results;
    } catch (err) {
      console.error(`[cron] lookup failed for ${label(source)}: ${err instanceof Error ? err.message : err}`);
      continue;
    }
    // 横長の写真のほうが 800x500 に切り抜いたときに崩れにくい
    const landscape = shuffle(results.filter((r) => (r.width ?? 0) >= (r.height ?? 0) * 1.2));
    console.log(`[cron] ${label(source)}: ${results.length} usable, ${landscape.length} landscape`);
    if (landscape.length === 0) continue;
    const used = await db
      .select({ id: images.sourceId })
      .from(images)
      .where(and(eq(images.source, "wikimedia"), inArray(images.sourceId, landscape.map((r) => r.id))))
      .all();
    const usedIds = new Set(used.map((u) => u.id));
    // 1 つの取得元から多くても 2 枚にして、似た写真ばかりにならないようにする
    const picks = landscape.filter((r) => !usedIds.has(r.id)).slice(0, Math.min(2, want - made));
    for (const p of picks) {
      try {
        const caption = CAPTION_CYCLE[(run + made) % CAPTION_CYCLE.length];
        const r = await createFromPhoto({ photoId: p.id, caption, createdBy: "cron", origin });
        if (!r.existed) made++;
      } catch (err) {
        console.error(`[cron] failed for ${p.id}: ${err instanceof Error ? err.message : err}`);
      }
    }
  }
  console.log(`[cron] made ${made} images (backfill=${backfill})`);
});

async function fillTagsUpTo(max: number): Promise<number> {
  let total = 0;
  for (let i = 0; i < max / 10; i++) {
    const n = await fillMissingTags(10);
    total += n;
    if (n < 10) break;
  }
  return total;
}

// 前の実行から今回の実行までに作られた公開中の画像。images_status_created の索引で読むので、読む行は新しい分だけ
async function announceNewImages(time: number) {
  const until = new Date(time).toISOString();
  const since = new Date(time - 3_600_000).toISOString();
  const rows = await db
    .select({ id: images.id })
    .from(images)
    .where(and(eq(images.status, "published"), gte(images.createdAt, since), lt(images.createdAt, until)))
    .all();
  const sent = await notifyIndexNow(rows.map((r) => r.id));
  if (sent > 0) console.log(`[cron] indexnow: sent ${sent} urls`);
}
