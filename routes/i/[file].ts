// GET /i/:id.webp  画像の配信。R2 は公開せず、ここを通す（隠した画像は配らない）
import { images } from "@schema";
import { defineHandler } from "void";
import { db, eq } from "void/db";
import { storage } from "void/storage";
import { isImageId } from "../../src/ids";

export const GET = defineHandler(async (c) => {
  const id = (c.req.param("file") ?? "").replace(/\.webp$/, "");
  if (!isImageId(id)) return c.notFound();
  const row = await db.select({ r2Key: images.r2Key, status: images.status }).from(images).where(eq(images.id, id)).get();
  if (!row || row.status !== "published") return c.notFound();

  const etag = c.req.header("If-None-Match");
  const obj = await storage.get(row.r2Key);
  if (!obj) return c.notFound();
  const headers = new Headers({
    "Content-Type": "image/webp",
    // GitHub の camo がキャッシュする。隠したときに早めに消えるよう1日にとどめる
    "Cache-Control": "public, max-age=86400",
    ETag: obj.httpEtag,
    "X-Content-Type-Options": "nosniff",
    "Access-Control-Allow-Origin": "*",
  });
  if (etag && etag === obj.httpEtag) return new Response(null, { status: 304, headers });
  return new Response(obj.body, { headers });
});
