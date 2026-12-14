import { images } from "@schema";
import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { and, count, db, eq, inArray } from "void/db";
import { isFiltered, parseFilter } from "../src/filter";
import { whereFor } from "../src/gallery";
import { orderFor, parseSeed, parseSort } from "../src/order";
import { originOf, present } from "../src/present";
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
  const rows = await db
    .select()
    .from(images)
    .where(where)
    .orderBy(...orderFor(sort, seed ?? 1))
    .limit(PAGE_SIZE + 1);
  // 絞り込んだときだけ件数を出す（「12枚」）。絞り込まないときは数えない
  const total = isFiltered(filter) ? ((await db.select({ n: count() }).from(images).where(where).get())?.n ?? 0) : null;
  const origin = originOf(c.req.url);
  // 最近コピーした画像（Cookie の ID）。サーバーで描いておけば、開いた後に一覧が差し込まれて画面が動くことがない。
  // 主キーで引くので、読む行は ID の数（12 行）まで。消えた・非公開の画像は出さない
  const recentIds = recentIdsFromCookie(c.req.header("Cookie"));
  const recentRows = recentIds.length
    ? await db.select().from(images).where(and(inArray(images.id, recentIds), eq(images.status, "published")))
    : [];
  const recentById = new Map(recentRows.map((r) => [r.id, r]));
  const recent = recentIds.flatMap((id) => {
    const r = recentById.get(id);
    return r ? [present(r, origin)] : [];
  });
  return {
    recent,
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
