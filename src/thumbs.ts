// 一覧用の小さな画像（サムネイル）。PR に貼る 800x500（/i/:id.webp）とは別に、400x250 を用意する。
//
// - 拡張のポップアップ（1 枚の幅が約 180px）や、ギャラリーを等倍の画面で見るときに使う。1 枚 100KB 前後が 20KB ほどになる
// - 作るのは画像を作ったとき（src/lgtm.ts）と、まだ無いものを cron が少しずつ（crons/collect.ts）だけ。
//   配信（/i/:id.thumb.webp）では変換を呼ばない。外からのリクエストで Images の無料枠（月 5,000 変換）を使わせないため
// - 無いときは配信が元の画像を返す
// - 置き場所は元の画像の隣（images/:id.webp → images/:id.thumb.webp）。画像を消すときは deleteImageFiles() で両方消す
import { env as workerEnv } from "cloudflare:workers";
import { storage } from "void/storage";

export const THUMB_W = 400;
export const THUMB_H = 250;

const images_ = () => (workerEnv as unknown as { IMAGES?: ImagesBinding }).IMAGES;

export function thumbKey(r2Key: string): string {
  return r2Key.replace(/\.webp$/, ".thumb.webp");
}

/** 800x500 の画像からサムネイルを作って置く。作れなかったら false（配信は元の画像で代わりにする） */
export async function putThumb(r2Key: string, webp: Uint8Array): Promise<boolean> {
  const binding = images_();
  if (!binding) return false;
  try {
    const result = await binding
      .input(new Response(webp.slice()).body as ReadableStream<Uint8Array>)
      .transform({ width: THUMB_W, height: THUMB_H, fit: "cover" })
      .output({ format: "image/webp", quality: 78 });
    const thumb = new Uint8Array(await new Response(result.image()).arrayBuffer());
    await storage.put(thumbKey(r2Key), thumb, { httpMetadata: { contentType: "image/webp" } });
    return true;
  } catch (err) {
    console.error("[thumbs] could not make a thumbnail", err instanceof Error ? err.message : err);
    return false;
  }
}

/** 画像の本体とサムネイルを R2 から消す */
export async function deleteImageFiles(r2Key: string): Promise<void> {
  if (!r2Key) return;
  await Promise.all([storage.delete(r2Key), storage.delete(thumbKey(r2Key))]);
}

/**
 * サムネイルがまだ無い画像に作る（cron から呼ぶ）。1 回に作るのは max 枚まで。
 * R2 の一覧（images/ の下）から、隣に .thumb.webp の無いものを探す。消した画像は R2 に無いので対象にならない
 */
export async function fillMissingThumbs(max: number): Promise<number> {
  const keys = new Set<string>();
  let cursor: string | undefined;
  // 1 回の一覧で 1,000 件。画像が増えても 5 回（5,000 件）までにとどめる
  for (let i = 0; i < 5; i++) {
    const page = await storage.list({ prefix: "images/", cursor });
    for (const o of page.objects) keys.add(o.key);
    if (!page.truncated) break;
    cursor = page.cursor;
  }
  const missing = [...keys].filter((k) => !k.endsWith(".thumb.webp") && !keys.has(thumbKey(k))).slice(0, max);
  let made = 0;
  for (const key of missing) {
    const obj = await storage.get(key);
    if (!obj) continue;
    if (await putThumb(key, new Uint8Array(await obj.arrayBuffer()))) made++;
    else break; // 枠が尽きたときなどは、次の回に回す
  }
  return made;
}
