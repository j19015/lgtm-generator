// Wikimedia Commons から写真を選び、LGTM を自動で作る。ギャラリーを選べる量に保つためのもの。
//
// - 公開中が TARGET 枚に届くまでは、毎時 BACKFILL_PER_RUN 枚ずつ作る（2 日ほどで届く）
// - 届いた後は、毎日 04:00（日本時間）に DAILY 枚だけ足す
// Images の無料枠（月 5,000 変換）には、TARGET までの約 300 枚と毎日 8 枚で収まる。
// 1 枚ごとにサムネイル（src/thumbs.ts）でもう 1 回使うので、多く見ても約 600 回と毎日 16 回。
//
// 写真は Commons の Quality images（審査を通った写真）に絞り、キーワードは学名など
// 取り違えの起きにくいものにする（"otter" で飛行機の DHC-3 Otter が出たため）。
import { env } from "cloudflare:workers";
import { images } from "@schema";
import { and, count, db, eq, inArray } from "void/db";
import { defineScheduled } from "void";
import type { Caption } from "../src/captions";
import { createFromPhoto } from "../src/lgtm";
import { type PhotoResult, searchPhotos } from "../src/photos";
import { fillMissingThumbs } from "../src/thumbs";

export const cron = "0 * * * *";

const TARGET = 300;
const BACKFILL_PER_RUN = 6;
const DAILY = 8;
const DAILY_HOUR_UTC = 19; // 04:00 JST
// 1 回の実行で検索するキーワードの上限（Workers のサブリクエスト数に収めるため）
const MAX_SEARCHES = 6;

const KEYWORDS = [
  "Felis catus", "kitten", "puppy", "Golden retriever", "Labrador retriever", "Vulpes vulpes",
  "Phoca vitulina", "Erinaceus", "Phascolarctos cinereus", "Suricata suricatta", "Athene noctua",
  "Bubo bubo", "Strix", "Spheniscus", "Aptenodytes", "Ailurus fulgens", "Hydrochoerus hydrochaeris",
  "Sciurus", "Oryctolagus cuniculus", "Lutra lutra", "Enhydra lutris", "Ailuropoda melanoleuca",
  "Vicugna pacos", "Capra hircus", "Equus ferus caballus", "Cygnus", "Psittacidae", "Pygoscelis",
  "Tamias", "Marmota", "Mesocricetus auratus", "Panthera leo", "Ursus arctos", "Delphinidae",
  "Milky Way", "aurora borealis", "fireworks", "rocket launch", "sunrise mountain", "waterfall",
];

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
  const hour = new Date(time).getUTCHours();
  const published = await db.select({ n: count() }).from(images).where(eq(images.status, "published")).get();
  const backfill = (published?.n ?? 0) < TARGET;
  if (!backfill && hour !== DAILY_HOUR_UTC) return;
  const want = backfill ? BACKFILL_PER_RUN : DAILY;

  const origin = (env as unknown as { SITE_URL: string }).SITE_URL;
  const run = Math.floor(time / 3_600_000);
  // 同じキーワードでも、一巡するごとに別のページを見る
  const page = 1 + (Math.floor(run / KEYWORDS.length) % 3);
  let made = 0;
  for (let i = 0; i < MAX_SEARCHES && made < want; i++) {
    const keyword = KEYWORDS[(run + i * 7) % KEYWORDS.length];
    let results: PhotoResult[];
    try {
      ({ results } = await searchPhotos(keyword, page, { qualityOnly: true }));
    } catch (err) {
      console.error(`[cron] search failed for ${keyword}`, err);
      continue;
    }
    // 横長の写真のほうが 800x500 に切り抜いたときに崩れにくい
    const landscape = results.filter((r) => (r.width ?? 0) >= (r.height ?? 0) * 1.2);
    if (landscape.length === 0) continue;
    const used = await db
      .select({ id: images.sourceId })
      .from(images)
      .where(and(eq(images.source, "wikimedia"), inArray(images.sourceId, landscape.map((r) => r.id))))
      .all();
    const usedIds = new Set(used.map((u) => u.id));
    // 1 キーワードから多くても 2 枚にして、似た写真ばかりにならないようにする
    const picks = landscape.filter((r) => !usedIds.has(r.id)).slice(0, Math.min(2, want - made));
    for (const p of picks) {
      try {
        const caption = CAPTION_CYCLE[(run + made) % CAPTION_CYCLE.length];
        const r = await createFromPhoto({ photoId: p.id, caption, createdBy: "cron", origin });
        if (!r.existed) made++;
      } catch (err) {
        console.error(`[cron] failed for ${p.id}`, err);
      }
    }
  }
  console.log(`[cron] made ${made} images (backfill=${backfill})`);
});
