// GET /llms.txt  AI のエージェント向けの目次（https://llmstxt.org の形）。GIPHY などにならって置く。
// /docs のページや API・MCP を変えたら、ここもそろえる
import { defineHandler } from "void";
import { CAPTION_GROUPS } from "../src/captions";
import { TAGS } from "../src/tags";
import { siteUrl } from "../src/site";

export const GET = defineHandler((c) => {
  const base = siteUrl(new URL(c.req.url).origin);
  const captions = Object.keys(CAPTION_GROUPS).join(" / ");
  const tags = TAGS.map((t) => t.key).join(" / ");
  const body = `# lgtmkit

> GitHub のプルリクエストに貼る LGTM 画像のギャラリー（${base}）。画像を押すと Markdown がコピーされる。写真は Wikimedia Commons の CC0・パブリックドメイン・CC BY の作品と、審査を通った利用者の投稿。公開 API はキーもログインもいらない。

画像を PR に貼るときは、API が返す \`markdown\`（\`[![LGTM](画像)](詳細ページ)\`）をそのまま使う。詳細ページへのリンクが、CC BY の写真のクレジット表示になる。

## Docs

- [API](${base}/docs/api): 公開 API の説明。すぐ試す例、使うときの決まり、画像の形、エンドポイント、エラー
- [MCP](${base}/docs/mcp): AI エージェントが PR を承認するときに LGTM 画像を添える MCP サーバーの入れ方、頼み方、ツール
- [GitHub Action](${base}/docs/github-action): PR が Approve されたら LGTM 画像を1枚コメントする Action（\`uses: j19015/lgtmkit-action@v1\`、SHA での固定も可、権限は pull-requests: write だけ）
- [API・MCP の一覧](${base}/docs): API・Chrome 拡張など、ブラウザの外から使う方法
- タグごとの画像の一覧: ${base}/tags/cat のように \`/tags/タグ\`（${tags}）。英語は ${base}/en/tags/cat
- English: [API](${base}/en/docs/api) · [MCP](${base}/en/docs/mcp) · [GitHub Action](${base}/en/docs/github-action) · [Overview](${base}/en/docs)

## API

- [GET /api/images/random](${base}/docs/api#random): おまかせの1枚。\`{ "image": 画像 }\`。${base}/api/images/random 。\`source=commons\` で Wikimedia Commons の写真だけ（投稿を混ぜない）。\`tag=cat\` などでそのタグの中から（${tags}）
- [GET /api/images](${base}/docs/api#list): 一覧（24件ずつ）。\`sort\`（new / popular / random）、\`seed\`、\`page\`、\`q\`（言葉）、\`caption\`（${captions}）、\`tag\`（${tags}）
- [GET /api/images/:id](${base}/docs/api#one): 1枚。\`{ "image": 画像 }\`
- 一覧の応答: \`{ "images": [画像, ...], "nextPage": 2 または null, "seed": 数 または null }\`。続きは \`page=nextPage\` で読む
- 画像の形: \`id\`、\`caption\`（焼き込んだ文字）、\`markdown\`（貼る文字列）、\`imageUrl\`（800×500 の WebP、\`${base}/i/:id.webp\`）、\`thumbUrl\`、\`pageUrl\`、\`width\`、\`height\`、\`credit\`（写真なら \`{ title, creator, creatorUrl, sourceUrl, license, licenseUrl }\`、投稿なら null）、\`uploader\`（投稿なら \`{ name }\`）、\`tags\`（cat・dog などのタグの配列）、\`copyCount\`、\`createdAt\`
- エラー: \`{ "error": "理由" }\` と 4xx。どのサイトからでも読める（\`Access-Control-Allow-Origin: *\`）
- 回数の制限: API の読み取りと MCP を合わせて、1つの IP あたり1分に120回。超えると 429 と \`Retry-After\`（秒）

## MCP

- [MCP サーバー](${base}/docs/mcp#install): ${base}/mcp（Streamable HTTP、認証なし、読み取りのみ）。Claude Code なら \`claude mcp add --transport http --scope user lgtm ${base}/mcp\`
- [get_lgtm_image](${base}/docs/mcp#tools): おまかせの1枚の Markdown。\`query\`（言葉）、\`caption\`（${captions}）で絞り込める
- [search_lgtm_images](${base}/docs/mcp#tools): 言葉に合う画像を最大10枚。\`query\`（必須）、\`caption\`、\`limit\`（1〜10、既定 5）
- ツールの \`structuredContent.images\`: \`id\`・\`caption\`・\`markdown\`・\`imageUrl\`・\`pageUrl\`・\`title\`・\`credit\`（API と同じ形、投稿なら null）・\`creditText\`（「作者, ライセンス」）・\`uploader\`
- [approve_with_lgtm](${base}/docs/mcp#prompt): レビューして問題が無ければ LGTM 画像つきで承認するプロンプト。引数 \`pr\`（省略可）

## Optional

- [使い方](${base}/about): サイトの使い方と写真のライセンス
- [利用規約](${base}/terms)
- [Chrome 拡張](${base}/extension)
`;
  return c.body(body, 200, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" });
});
