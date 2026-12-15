// IndexNow: 新しく公開したページを Bing などの検索エンジンにすぐ知らせる（https://www.indexnow.org）。
// Bing・Yandex・Naver・Seznam が受け取り、参加しているエンジンどうしで共有される。Google は使っていない（sitemap で拾われる）。
//
// - 鍵は所有の確認に使う公開の値（秘密ではない）。/indexnow-key.txt で同じ値を配る（routes/indexnow-key.txt.ts）
// - 送るのは公開中の詳細ページ（/p/:id）だけ。失敗しても公開そのものには関わらないので、ログに残すだけにする
// - ローカルの開発では送らない（SITE_URL が本番を指しているため）
import { siteUrl } from "./site";

export const INDEXNOW_KEY = "35a10a3911d7f9b3cb5ef9e9a86d71dc";

const ENDPOINT = "https://api.indexnow.org/indexnow";
// 1 回に送れるのは 10,000 件まで
const MAX_URLS = 10_000;

/**
 * 詳細ページの URL を IndexNow に送る。送った件数を返す（送らなかったら 0）。
 * requestOrigin を渡すと、本番のホスト（SITE_URL）で動いているときだけ送る（手元で本番のビルドを動かしたときに送らないため）
 */
export async function notifyIndexNow(imageIds: string[], requestOrigin?: string): Promise<number> {
  if (import.meta.env.DEV || imageIds.length === 0) return 0;
  const base = siteUrl();
  if (!base.startsWith("https://")) return 0;
  const host = new URL(base).host;
  if (requestOrigin && new URL(requestOrigin).host !== host) return 0;
  // 英語版（/en/p/:id）も一緒に送る。1回で送れる数に収めるため、画像の数は半分まで
  const urlList = imageIds.slice(0, Math.floor(MAX_URLS / 2)).flatMap((id) => [`${base}/p/${id}`, `${base}/en/p/${id}`]);
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: `${base}/indexnow-key.txt`, urlList }),
    });
    // 200（受け付けた）・202（鍵の確認待ち）が成功。それ以外は理由をログに残す
    if (res.status !== 200 && res.status !== 202) {
      console.warn(`[indexnow] ${res.status} ${(await res.text().catch(() => "")).slice(0, 200)}`);
      return 0;
    }
    return urlList.length;
  } catch (err) {
    console.warn("[indexnow] failed", err instanceof Error ? err.message : err);
    return 0;
  }
}
