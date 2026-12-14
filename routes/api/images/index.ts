// GET  /api/images  一覧（?sort=new|popular&page=1）
// POST /api/images  Openverse の画像から LGTM を作る（{ openverseId, caption }）
import { images } from "@schema";
import { defineHandler } from "void";
import { env } from "void/env";
import { and, count, db, desc, eq, gt } from "void/db";
import { isCaption } from "../../../src/captions";
import { clientHash } from "../../../src/ids";
import { createFromOpenverse, GenerateError } from "../../../src/lgtm";
import { isOpenverseId } from "../../../src/openverse";
import { originOf, present } from "../../../src/present";

const PAGE_SIZE = 24;
// 1人（IP のハッシュ）あたり1時間に作れる枚数
const CREATES_PER_HOUR = 20;

export const GET = defineHandler(async (c) => {
  const sort = c.req.query("sort") === "popular" ? "popular" : "new";
  const page = Math.min(500, Math.max(1, Number.parseInt(c.req.query("page") ?? "1", 10) || 1));
  const rows = await db
    .select()
    .from(images)
    .where(eq(images.status, "published"))
    .orderBy(...(sort === "popular" ? [desc(images.copyCount), desc(images.createdAt)] : [desc(images.createdAt)]))
    .limit(PAGE_SIZE + 1)
    .offset((page - 1) * PAGE_SIZE);
  const origin = originOf(c.req.url);
  return {
    images: rows.slice(0, PAGE_SIZE).map((r) => present(r, origin)),
    nextPage: rows.length > PAGE_SIZE ? page + 1 : null,
  };
});

export const POST = defineHandler(async (c) => {
  const body = (await c.req.json().catch(() => null)) as { openverseId?: unknown; caption?: unknown } | null;
  if (!body || !isOpenverseId(body.openverseId)) return c.json({ error: "画像を選んでください" }, 400);
  if (!isCaption(body.caption)) return c.json({ error: "文字を選んでください" }, 400);

  const who = await clientHash(c.req.header("CF-Connecting-IP"), env.HASH_SALT ?? "lgtm-generator");
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const [{ n }] = await db
    .select({ n: count() })
    .from(images)
    .where(and(eq(images.createdBy, who), gt(images.createdAt, since)));
  if (n >= CREATES_PER_HOUR) {
    return c.json({ error: "作りすぎです。少し時間をおいてからもう一度どうぞ" }, 429);
  }

  try {
    const created = await createFromOpenverse({
      openverseId: body.openverseId,
      caption: body.caption,
      createdBy: who,
      origin: originOf(c.req.url),
    });
    const row = await db.select().from(images).where(eq(images.id, created.id)).get();
    return c.json({ image: present(row!, originOf(c.req.url)), existed: created.existed }, created.existed ? 200 : 201);
  } catch (err) {
    if (err instanceof GenerateError) return c.json({ error: err.message }, err.status as 400);
    console.error("[lgtm] create failed", err instanceof Error ? err.message : err);
    return c.json({ error: "画像を作れませんでした。別の写真で試してください" }, 500);
  }
});
