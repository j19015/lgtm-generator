// GET /llms.txt  AI のエージェント向けの目次（https://llmstxt.org の形）。GIPHY などにならって置く。
// /docs のページや API を変えたら、ここもそろえる。MCP の節は /docs/mcp を作ったときに足す
import { defineHandler } from "void";
import { CAPTION_GROUPS } from "../src/captions";
import { siteUrl } from "../src/site";

export const GET = defineHandler((c) => {
  const base = siteUrl(new URL(c.req.url).origin);
  const captions = Object.keys(CAPTION_GROUPS).join(" / ");
  const body = `# lgtm

> GitHub のプルリクエストに貼る LGTM 画像のギャラリー（${base}）。画像を押すと Markdown がコピーされる。写真は Wikimedia Commons の CC0・パブリックドメイン・CC BY の作品と、審査を通った利用者の投稿。公開 API はキーもログインもいらない。

画像を PR に貼るときは、API が返す \`markdown\`（\`[![LGTM](画像)](詳細ページ)\`）をそのまま使う。詳細ページへのリンクが、CC BY の写真のクレジット表示になる。

## Docs

- [API](${base}/docs/api): 公開 API の説明。すぐ試す例、使うときの決まり、画像の形、エンドポイント、エラー
- [開発者向けの一覧](${base}/docs): API・Chrome 拡張など、ブラウザの外から使う方法

## API

- [GET /api/images/random](${base}/docs/api#random): おまかせの1枚。\`{ "image": 画像 }\`。${base}/api/images/random
- [GET /api/images](${base}/docs/api#list): 一覧（24 件ずつ）。\`sort\`（new / popular / random）、\`seed\`、\`page\`、\`q\`（言葉）、\`caption\`（${captions}）
- [GET /api/images/:id](${base}/docs/api#one): 1枚。\`{ "image": 画像 }\`

## Optional

- [使い方](${base}/about): サイトの使い方と写真のライセンス
- [利用規約](${base}/terms)
- [Chrome 拡張](${base}/extension)
`;
  return c.body(body, 200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" });
});
