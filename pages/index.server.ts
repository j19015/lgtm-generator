import { images } from "@schema";
import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { db, eq } from "void/db";
import { orderFor, parseSeed, parseSort } from "../src/order";
import { originOf, present } from "../src/present";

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

export const head = defineHead(() => ({
  title: "PR に貼る LGTM 画像",
  titleTemplate: "%s — lgtm",
  meta: [
    { name: "description", content: "クリックするだけで、LGTM 画像の Markdown がコピーされます。CC ライセンスの写真から作った LGTM 画像のギャラリー。" },
    { property: "og:title", content: "LGTM — PR に貼る LGTM 画像" },
  ],
}));
