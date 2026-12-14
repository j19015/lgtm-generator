import { images } from "@schema";
import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { db, desc, eq } from "void/db";
import { originOf, present } from "../src/present";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, jsonLd, siteUrl } from "../src/site";

export type Props = InferProps<typeof loader>;

const PAGE_SIZE = 24;

export const loader = defineHandler(async (c) => {
  const sort = c.req.query("sort") === "popular" ? "popular" : "new";
  const rows = await db
    .select()
    .from(images)
    .where(eq(images.status, "published"))
    .orderBy(...(sort === "popular" ? [desc(images.copyCount), desc(images.createdAt)] : [desc(images.createdAt)]))
    .limit(PAGE_SIZE + 1);
  const origin = originOf(c.req.url);
  return {
    sort,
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
