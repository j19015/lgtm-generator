import { images } from "@schema";
import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { db, desc, eq } from "void/db";
import { originOf, present } from "../src/present";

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

export const head = defineHead(() => ({
  title: "PR に貼る LGTM 画像",
  titleTemplate: "%s — lgtm",
  meta: [
    { name: "description", content: "クリックするだけで、LGTM 画像の Markdown がコピーされます。CC ライセンスの写真から作った LGTM 画像のギャラリー。" },
    { property: "og:title", content: "LGTM — PR に貼る LGTM 画像" },
  ],
}));
