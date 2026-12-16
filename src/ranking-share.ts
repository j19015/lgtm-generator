// 週間ランキングを X に共有するときの文（/ranking の「X で共有」と、毎週の告知の下書き）。
// 画面からも読むので DB に触らない。X の字数（日本語 2・URL 23 で 280）に収まるよう、上位 3 枚だけを短く書く
import type { Lang } from "./locale";
import { type Tag, tagLabel } from "./tags";
import { weekLabel } from "./week";

type Item = { rank: number; caption: string; tags: readonly Tag[] };

export function rankingUrl(base: string, week: string, lang: Lang): string {
  return `${base}${lang === "en" ? "/en" : ""}/ranking/${week}`;
}

export function rankingShareText(week: string, current: boolean, items: readonly Item[], lang: Lang): string {
  const range = weekLabel(week, lang);
  const en = lang === "en";
  const head = en
    ? current
      ? `Most-copied LGTM images on lgtmkit this week so far (${range})`
      : `Most-copied LGTM images on lgtmkit, week of ${range}`
    : current
      ? `lgtmkit で今週よく使われている LGTM 画像です（${range}、集計中）`
      : `lgtmkit の週間ランキング（${range}）です。よく使われた LGTM 画像を並べました`;
  const lines = items.slice(0, 3).map((i) => {
    const tag = i.tags[0];
    if (en) return `#${i.rank} “${i.caption}”${tag ? ` (${tagLabel(tag, "en").toLowerCase()})` : ""}`;
    return `${i.rank}位 ${tag ? `${tagLabel(tag, "ja")}の` : ""}「${i.caption}」`;
  });
  return [head, ...lines].join("\n");
}

export function xIntentUrl(text: string, url: string): string {
  // 空白を + にする URLSearchParams ではなく、%20 にする書き方でそろえる
  return `https://x.com/intent/post?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
}
