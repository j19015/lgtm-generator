// POST /api/images/:id/report  通報。別々の人から3件集まったら一覧と配信から外す
import { images, reports } from "@schema";
import { defineHandler } from "void";
import { env } from "void/env";
import { db, eq, sql } from "void/db";
import { clientHash, isImageId } from "../../../../src/ids";

const HIDE_AFTER = 3;

export const POST = defineHandler(async (c) => {
  const id = c.req.param("id");
  if (!isImageId(id)) return c.json({ error: "見つかりません" }, 404);
  const exists = await db.select({ id: images.id }).from(images).where(eq(images.id, id)).get();
  if (!exists) return c.json({ error: "見つかりません" }, 404);

  const body = (await c.req.json().catch(() => ({}))) as { reason?: unknown };
  const reason = typeof body.reason === "string" ? body.reason.slice(0, 500) : null;
  const who = await clientHash(c.req.header("CF-Connecting-IP"), env.HASH_SALT ?? "lgtm-generator");

  const inserted = await db.insert(reports).values({ imageId: id, reporterHash: who, reason }).onConflictDoNothing().returning();
  if (inserted.length > 0) {
    await db
      .update(images)
      .set({
        reportCount: sql`${images.reportCount} + 1`,
        status: sql`CASE WHEN ${images.reportCount} + 1 >= ${HIDE_AFTER} THEN 'hidden' ELSE ${images.status} END`,
      })
      .where(eq(images.id, id));
  }
  return { ok: true };
});
