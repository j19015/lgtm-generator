import { images } from "@schema";
import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";
import { and, db, desc, eq, ne } from "void/db";
import { originOf, presentOwn } from "../src/present";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  // M2: ログインしていないときは、理由を出してログインを促す（黙って /upload に飛ばさない）
  const user = getUser();
  if (!user) return { images: [], signedIn: false as const };
  const rows = await db.select().from(images).where(and(eq(images.uploaderId, user.id), ne(images.status, "deleted"))).orderBy(desc(images.createdAt)).limit(200);
  const origin = originOf(c.req.url);
  return { images: rows.map((r) => presentOwn(r, origin)), signedIn: true as const };
});

export const head = defineHead(() => ({ title: "自分の投稿", titleTemplate: "%s — lgtmkit" }));
