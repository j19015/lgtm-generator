import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { imageSearch } from "../../src/mcp-tools";
import { originOf } from "../../src/present";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  // コメントの見本に使う1枚。MCP の説明と同じく、メモリに持った一覧から選ぶ（開くたびに D1 を読まない）
  const [sample] = await imageSearch(originOf(c.req.url)).find({ limit: 1 });
  return { sample: sample ?? null };
});

const description =
  "PR が Approve されたら、LGTM 画像を1枚コメントする GitHub Action です。ワークフローを1つ置くだけで、キーも追加の Secret もいりません。";

export const head = defineHead(() => ({
  title: "GitHub Action",
  titleTemplate: "%s — lgtmkit",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "GitHub Action — lgtmkit" },
    { property: "og:description", content: description },
  ],
}));
