import { images } from "@schema";
import { HTTPException } from "hono/http-exception";
import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { and, db, eq } from "void/db";
import { isImageId } from "../../src/ids";
import { originOf, present } from "../../src/present";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const id = c.req.param("id");
  if (!isImageId(id)) throw new HTTPException(404, { message: "見つかりません" });
  const row = await db.select().from(images).where(and(eq(images.id, id), eq(images.status, "published"))).get();
  if (!row) throw new HTTPException(404, { message: "見つかりません" });
  return { image: present(row, originOf(c.req.url)) };
});

export const head = defineHead<Props>((_c, { image }) => ({
  title: `${image.caption}${image.credit?.creator ? ` — Photo by ${image.credit.creator}` : ""}`,
  titleTemplate: "%s — lgtm",
  meta: [
    { property: "og:type", content: "article" },
    { property: "og:title", content: `${image.caption} — lgtm` },
    { property: "og:image", content: image.imageUrl },
    { property: "og:image:width", content: String(image.width) },
    { property: "og:image:height", content: String(image.height) },
    { name: "twitter:card", content: "summary_large_image" },
  ],
}));
