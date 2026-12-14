// ギャラリーの絞り込みの条件。画面からも読むので、DB に触るもの（src/gallery.ts）と分けておく
import { type CaptionGroup, isCaptionGroup } from "./captions";

// 言葉は5つ、全体で60文字まで。長い検索は D1 の LIKE を重くするだけなので切る
export const MAX_TERMS = 5;
const MAX_QUERY = 60;

export type Filter = { q: string; caption: CaptionGroup | null };

export function parseFilter(q: string | undefined, caption: string | undefined): Filter {
  return {
    q: (q ?? "").replace(/\s+/g, " ").trim().slice(0, MAX_QUERY),
    caption: isCaptionGroup(caption) ? caption : null,
  };
}

export function isFiltered(f: Filter): boolean {
  return f.q !== "" || f.caption !== null;
}

// 画面の URL と「もっと見る」の API に付けるクエリ（空のものは付けない）
export function filterParams(f: Filter): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.caption) p.set("caption", f.caption);
  return p.toString();
}
