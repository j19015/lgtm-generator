import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { imageSearch } from "../src/mcp-tools";
import { originOf } from "../src/present";
import { siteUrl } from "../src/site";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const origin = originOf(c.req.url);
  // 承認コメントの見本に使う1枚。MCP と同じ、メモリに持った一覧から選ぶ（開くたびに D1 を全部読まない）
  const [sample] = await imageSearch(origin).find({ limit: 1 });
  return {
    // 案内するのは正規の URL（lgtmkit.com）。手元の開発中はその場の origin
    mcpUrl: `${import.meta.env.DEV ? origin : siteUrl(origin)}/mcp`,
    sample: sample ?? null,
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
