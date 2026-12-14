// GET /llms.txt  AI のエージェント向けの目次（https://llmstxt.org の形）。GIPHY などにならって置く。
// /docs のページや API・MCP を変えたら、ここもそろえる
import { defineHandler } from "void";
import { siteUrl } from "../src/site";

export const GET = defineHandler((c) => {
  const base = siteUrl(new URL(c.req.url).origin);
  const body = `# lgtm

> GitHub のプルリクエストに貼る LGTM 画像のギャラリー（${base}）。画像を押すと Markdown がコピーされる。写真は Wikimedia Commons の CC0・パブリックドメイン・CC BY の作品と、審査を通った利用者の投稿。公開 API はキーもログインもいらない。

画像を PR に貼るときは、API が返す \`markdown\`（\`[![LGTM](画像)](詳細ページ)\`）をそのまま使う。詳細ページへのリンクが、CC BY の写真のクレジット表示になる。

## Docs

- [API](${base}/docs/api): 公開 API の説明。すぐ試す例、使うときの決まり、画像の形、エンドポイント、エラー
- [MCP](${base}/docs/mcp): AI エージェントが PR を承認するときに LGTM 画像を添える MCP サーバーの入れ方とツール
- [開発者向けの一覧](${base}/docs): API・Chrome 拡張など、ブラウザの外から使う方法

## API

- [GET /api/images/random](${base}/api/images/random): おまかせの1枚。\`{ "image": 画像 }\`
- [GET /api/images](${base}/api/images): 一覧（24 件ずつ）。\`sort\`（new / popular / random）、\`page\`、\`q\`（言葉）、\`caption\`（lgtm / ship-it / approved）
- GET ${base}/api/images/{id}: 1枚。\`{ "image": 画像 }\`

## MCP

- MCP サーバー: ${base}/mcp（Streamable HTTP、認証なし、読み取りのみ）。Claude Code なら \`claude mcp add --transport http --scope user lgtm ${base}/mcp\`
- \`get_lgtm_image\`: おまかせの1枚の Markdown。\`query\`（言葉）、\`caption\`（lgtm / ship-it / approved）で絞り込める
- \`search_lgtm_images\`: 言葉に合う画像を最大 10 枚

## Optional

- [使い方](${base}/about): サイトの使い方と写真のライセンス
- [利用規約](${base}/terms)
- [Chrome 拡張](${base}/extension)
`;
  return c.body(body, 200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" });
});
