import { images } from "@schema";
import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { requireAuth } from "void/auth";
import { db, desc, eq } from "void/db";
import { originOf, presentOwn } from "../src/present";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const user = requireAuth(c, { throwRedirect: "/upload" });
  const rows = await db.select().from(images).where(eq(images.uploaderId, user.id)).orderBy(desc(images.createdAt)).limit(200);
  const origin = originOf(c.req.url);
  return { images: rows.map((r) => presentOwn(r, origin)) };
});

export const head = defineHead(() => ({ title: "自分の投稿", titleTemplate: "%s — lgtm" }));
