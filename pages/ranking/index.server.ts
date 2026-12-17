import { HTTPException } from "hono/http-exception";
import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { EARLY_COPY_SCRIPT } from "../../src/early-copy";
import { favoriteIdsFromCookie } from "../../src/favorites";
import type { Lang } from "../../src/locale";
import { originOf } from "../../src/present";
import { weeklyRanking } from "../../src/ranking";
import { siteUrl } from "../../src/site";
import { FIRST_WEEK, isWeek, shiftWeek, weekLabel, weekOf } from "../../src/week";

export type Props = InferProps<typeof loader>;

// 週間ランキング。/ranking は終わった直近の週（まだ無ければ今週の途中経過）、/ranking/2026-12-14 はその週。
// 週ごとの URL を持たせるのは、X で告知したリンクを後から開いても同じ中身を見せるため（src/week.ts）
export const loader = defineHandler(async (c) => {
  const now = new Date();
  const thisWeek = weekOf(now);
  const asked = c.req.param("week");
  if (asked !== undefined && !isWeek(asked, now)) throw new HTTPException(404, { message: "見つかりません" });
  const origin = originOf(c.req.url);
  let week = asked ?? shiftWeek(thisWeek, -1);
  let items = week >= FIRST_WEEK ? await weeklyRanking(week, origin) : [];
  // 先週の分がまだ無い（集計を始めた週など）ときは、今週の途中経過を出す
  if (asked === undefined && items.length === 0) {
    week = thisWeek;
    items = await weeklyRanking(week, origin);
  }
  const prev = shiftWeek(week, -1);
  const next = shiftWeek(week, 1);
  const favoriteIds = favoriteIdsFromCookie(c.req.header("Cookie"));
  return {
    week,
    // 今週はまだ数えている途中
    current: week === thisWeek,
    prevWeek: prev >= FIRST_WEEK ? prev : null,
    nextWeek: next <= thisWeek ? next : null,
    thisWeek,
    // 共有のリンクに使う正規の URL の頭（https://lgtmkit.com）
    base: siteUrl(origin),
    items,
    favorites: items.filter((i) => favoriteIds.includes(i.id)).map((i) => i.id),
  };
});

export const head = defineHead<Props>((c, props) => rankingHead(c, props, "ja"));

export function rankingHead(c: { req: { url: string } }, { week, current, items }: Pick<Props, "week" | "current" | "items">, lang: Lang) {
  const en = lang === "en";
  const base = siteUrl(new URL(c.req.url).origin);
  const range = weekLabel(week, lang, true);
  const title = en ? `Weekly ranking (${range})` : `週間ランキング（${range}）`;
  const description = en
    ? `The LGTM images copied most often ${current ? "this week so far" : `in the week of ${range}`}. Click one to copy its Markdown for a GitHub pull request.`
    : `${current ? "今週これまでに" : `${range} の週に`}よくコピーされた LGTM 画像です。押すと Markdown をコピーして、GitHub の PR に貼れます。`;
  const top = items[0];
  return {
    title,
    titleTemplate: "%s — lgtmkit",
    meta: [
      { name: "description", content: description },
      { property: "og:title", content: `${title} — lgtmkit` },
      { property: "og:description", content: description },
      // 1 位の画像を X などのプレビューに使う（詳細ページと同じ 800×500 の WebP）
      ...(top
        ? [
            { property: "og:image", content: `${base}/i/${top.id}.webp` },
            { property: "og:image:type", content: "image/webp" },
            { property: "og:image:width", content: String(top.width) },
            { property: "og:image:height", content: String(top.height) },
            { property: "og:image:alt", content: top.caption },
            { name: "twitter:card", content: "summary_large_image" },
          ]
        : []),
      // 中身の無い週は検索に出さない
      ...(items.length === 0 ? [{ name: "robots", content: "noindex, follow" }] : []),
    ],
    script: [{ innerHTML: EARLY_COPY_SCRIPT }],
  };
}
