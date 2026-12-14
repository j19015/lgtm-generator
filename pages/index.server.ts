import { images } from "@schema";
import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { db, eq } from "void/db";
import { orderFor, parseSeed, parseSort } from "../src/order";
import { originOf, present } from "../src/present";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, jsonLd, siteUrl } from "../src/site";

export type Props = InferProps<typeof loader>;

const PAGE_SIZE = 24;

export const loader = defineHandler(async (c) => {
  const sort = parseSort(c.req.query("sort"));
  // シャッフルのときだけ種を使う。「もっと見る」でも同じ並びを続けるため画面に渡す
  const seed = sort === "random" ? parseSeed(c.req.query("seed")) : null;
  const rows = await db
    .select()
    .from(images)
    .where(eq(images.status, "published"))
    .orderBy(...orderFor(sort, seed ?? 1))
    .limit(PAGE_SIZE + 1);
  const origin = originOf(c.req.url);
  return {
    sort,
    seed,
    images: rows.slice(0, PAGE_SIZE).map((r) => present(r, origin)),
    hasMore: rows.length > PAGE_SIZE,
  };
});

export const head = defineHead((c) => {
  const base = siteUrl(new URL(c.req.url).origin);
  return {
    // ホームはサイト名を含めた題にするので、末尾の「— lgtm」を付けない
    title: SITE_TITLE,
    titleTemplate: "",
    meta: [
      { name: "description", content: SITE_DESCRIPTION },
      { property: "og:title", content: SITE_TITLE },
      { property: "og:description", content: SITE_DESCRIPTION },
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
