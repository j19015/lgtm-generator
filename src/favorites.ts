// お気に入りの Cookie。画面（components/favorites.ts）とサーバー（pages/index.server.ts）の両方から使う。
// 中身は画像の ID を「.」でつないだもの（入れた新しい順、60 件まで。拡張のお気に入りと同じ上限）。
// 60 件で約 660 バイト。Cookie は画像の取得にも付いて送られるので、これより増やさない
import { isImageId } from "./ids";

export const FAVORITES_COOKIE = "lgtm_fav";
export const FAVORITES_LIMIT = 60;

export function favoriteIdsFromCookie(cookie: string | null | undefined): string[] {
  const m = new RegExp(`(?:^|;\\s*)${FAVORITES_COOKIE}=([^;]*)`).exec(cookie ?? "");
  if (!m) return [];
  const ids = m[1].split(".").filter(isImageId);
  return [...new Set(ids)].slice(0, FAVORITES_LIMIT);
}
