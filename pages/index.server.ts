import { images } from "@schema";
import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { count, db, inArray } from "void/db";
import { isFiltered, parseFilter } from "../src/filter";
import { whereFor } from "../src/gallery";
import { orderFor, parseSeed, parseSort } from "../src/order";
import { originOf, present } from "../src/present";
import { EARLY_COPY_SCRIPT } from "../src/early-copy";
import { favoriteIdsFromCookie } from "../src/favorites";
import { recentIdsFromCookie } from "../src/recent";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, jsonLd, siteUrl } from "../src/site";

export type Props = InferProps<typeof loader>;

const PAGE_SIZE = 24;

export const loader = defineHandler(async (c) => {
  const sort = parseSort(c.req.query("sort"));
  // シャッフルのときだけ種を使う。「もっと見る」でも同じ並びを続けるため画面に渡す
  const seed = sort === "random" ? parseSeed(c.req.query("seed")) : null;
  const filter = parseFilter(c.req.query("q"), c.req.query("caption"));
  const where = whereFor(filter);
  // 最近コピーした画像（Cookie の ID）。サーバーで描いておけば、開いた後に一覧が差し込まれて画面が動くことがない。
  // 主キーで引くので、読む行は ID の数（12 行）まで。消えた・非公開の画像は出さない
  const recentIds = recentIdsFromCookie(c.req.header("Cookie"));
  // お気に入り（Cookie の ID、60 件まで）も同じ作り。最近の分とまとめて 1 回で引く（読む行は合わせて 72 行まで）
  const favoriteIds = favoriteIdsFromCookie(c.req.header("Cookie"));
  const savedIds = [...new Set([...favoriteIds, ...recentIds])];
  // 3 つの読み取りは互いに関係しないので同時に投げる（D1 への往復は 1 回ずつ数十 ms かかる）
  const [rows, total, savedRows] = await Promise.all([
    db
      .select()
      .from(images)
      .where(where)
      .orderBy(...orderFor(sort, seed ?? 1))
      .limit(PAGE_SIZE + 1),
    // 絞り込んだときだけ件数を出す（「12枚」）。絞り込まないときは数えない
    isFiltered(filter) ? db.select({ n: count() }).from(images).where(where).get().then((r) => r?.n ?? 0) : Promise.resolve(null),
    savedIds.length
      ? db.select().from(images).where(inArray(images.id, savedIds))
      : Promise.resolve([]),
  ]);
  const origin = originOf(c.req.url);
  const savedById = new Map(savedRows.filter((r) => r.status === "published").map((r) => [r.id, r]));
  // 消えた・見送られた画像のお気に入りは、画面がブラウザから消す（60 枚の枠を使い続け、列にも出ないので外せないため）。
  // 確認待ち・一時的に隠したものは、戻ることがあるので残す
  const gone = new Set(savedRows.filter((r) => r.status === "deleted" || r.status === "rejected").map((r) => r.id));
  const found = new Set(savedRows.map((r) => r.id));
  const pick = (ids: string[]) =>
    ids.flatMap((id) => {
      const r = savedById.get(id);
      return r ? [present(r, origin)] : [];
    });
  return {
    favorites: pick(favoriteIds),
    goneFavorites: favoriteIds.filter((id) => !found.has(id) || gone.has(id)),
    recent: pick(recentIds),
    sort,
    seed,
    filter,
    total,
    images: rows.slice(0, PAGE_SIZE).map((r) => present(r, origin)),
    hasMore: rows.length > PAGE_SIZE,
  };
});

export const head = defineHead((c) => {
  const base = siteUrl(new URL(c.req.url).origin);
  // 絞り込んだ一覧は題も説明も同じなので、検索結果に出さない
  const filtered = isFiltered(parseFilter(c.req.query("q"), c.req.query("caption")));
  return {
    // ホームはサイト名を含めた題にするので、末尾の「— lgtmkit」を付けない
    title: SITE_TITLE,
    titleTemplate: "",
    meta: [
      { name: "description", content: SITE_DESCRIPTION },
      { property: "og:title", content: SITE_TITLE },
      { property: "og:description", content: SITE_DESCRIPTION },
      ...(filtered ? [{ name: "robots", content: "noindex, follow" }] : []),
    ],
    script: [
      { innerHTML: EARLY_COPY_SCRIPT },
      jsonLd({
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: SITE_NAME,
        alternateName: SITE_TITLE,
        url: `${base}/`,
        description: SITE_DESCRIPTION,
        inLanguage: "ja",
      }),
      jsonLd({
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: SITE_TITLE,
        url: `${base}/`,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires JavaScript",
        offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" },
        inLanguage: "ja",
      }),
    ],
  };
});
