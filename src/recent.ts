// 最近コピーした画像の Cookie。画面（components/recent.ts）とサーバー（pages/index.server.ts）の両方から使う。
// 中身は画像の ID を「.」でつないだもの（新しい順、12 件まで）
import { isImageId } from "./ids";

export const RECENT_COOKIE = "lgtm_recent";
export const RECENT_LIMIT = 12;

export function recentIdsFromCookie(cookie: string | null | undefined): string[] {
  const m = new RegExp(`(?:^|;\\s*)${RECENT_COOKIE}=([^;]*)`).exec(cookie ?? "");
  if (!m) return [];
  const ids = m[1].split(".").filter(isImageId);
  return [...new Set(ids)].slice(0, RECENT_LIMIT);
}

// トップでコピーしたことがある印（components/recent.ts の markSeen）。トップの説明を畳むかを決める
export const SEEN_COOKIE = "lgtm_seen";

export function seenFromCookie(cookie: string | null | undefined): boolean {
  return (cookie ?? "").split(/;\s*/).includes(`${SEEN_COOKIE}=1`);
}
