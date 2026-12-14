import { images } from "@schema";
import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { db, eq, sql } from "void/db";
import { originOf, present } from "../src/present";
import { siteUrl } from "../src/site";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const origin = originOf(c.req.url);
  // 承認コメントの見本に使う1枚
  const row = await db.select().from(images).where(eq(images.status, "published")).orderBy(sql`RANDOM()`).limit(1).get();
  return {
    // 案内するのは正規の URL（lgtmkit.com）。手元の開発中はその場の origin
    mcpUrl: `${import.meta.env.DEV ? origin : siteUrl(origin)}/mcp`,
    sample: row ? present(row, origin) : null,
  };
});

const description =
  "Claude Code などの AI エージェントが PR を承認するときに、LGTM 画像を添えられる MCP サーバーです。ログインもキーもいりません。";

export const head = defineHead(() => ({
  title: "AI のレビューで使う",
  titleTemplate: "%s — lgtm",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "AI のレビューで使う — lgtm" },
    { property: "og:description", content: description },
  ],
}));
