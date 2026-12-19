# 開発者向けの説明

lgtmkit の構成、API、開発とデプロイの手順、投稿と審査の仕組みをまとめています。使う人向けの説明は [README.md](../README.md)（英語）と [README.ja.md](../README.ja.md) にあります。

本番: https://lgtmkit.com

## 構成

すべて Cloudflare の上で動きます。

| 役割 | 使うもの |
| --- | --- |
| アプリ（画面と API） | [Void](https://void.cloud)（Vite + Hono + React）を Workers にデプロイ |
| 画像のメタデータ・通報・ログイン | D1 `lgtm-generator` |
| ログイン | Void の Better Auth（GitHub だけ、`auth.ts`） |
| 画像の本体（WebP） | R2 `lgtm-generator-images`（公開せず `/i/:id.webp` から配る） |
| 文字の焼き込み | Images binding の `text()` / `draw()` |
| 投稿の自動チェック | Workers AI（Clef、無料枠の中で使う） |
| 自動収集 | Cron Trigger（`crons/collect.ts`。Commons の Featured pictures・Quality images のカテゴリから取る。1,000 枚までは毎時 8 枚、その後は毎日 04:00 JST に 8 枚） |
| デプロイ | GitHub Actions（`.github/workflows/deploy.yml`） |

```
pages/      画面（ギャラリー・作る・投稿・詳細・週間ランキング・拡張・AI・API の説明・使い方・規約・管理）。*.server.ts がデータを読む
scripts/    手で動かす補助（ソーシャルプレビュー画像の生成）
routes/     API と画像の配信
src/        生成処理・Commons との通信など、画面と API で共有するもの
crons/      定期実行
extension/  Chrome 拡張（Manifest V3、ビルドなし。extension/README.md）
db/         Drizzle のスキーマとマイグレーション
public/     フォント（Anton、OFL）など
```

## API

Chrome 拡張からも使う JSON API です。公開している読み取りの API は、サイトの [/docs/api](https://lgtmkit.com/docs/api)（`pages/docs/api.tsx`）に仕様を書いています。挙動を変えたら、そのページと `/llms.txt`（`routes/llms.txt.ts`）もそろえます。開発者向けのページは `/docs` 以下にまとめ、部品は `components/docs.tsx`、見た目は `pages/docs/docs.css` です。

| メソッドとパス | 内容 |
| --- | --- |
| `GET /api/images?sort=new\|popular\|random&page=1&q=cat&caption=lgtm&tag=cat` | 一覧（24件ずつ）。`q` は言葉、`caption` は `lgtm`・`ship-it`・`approved`、`tag` はタグ（`src/tags.ts`）で絞り込む |
| `GET /api/images/random?tag=cat` | ランダムに1枚。`tag` でそのタグの中から（タグの公開中の ID を Worker のメモリに5分持って均等に選ぶ。新しく公開した画像は最大5分遅れて入る。`src/sample.ts`）、`source=commons` で写真だけ |
| `GET /api/images/:id` | 1枚 |
| `POST /api/images` | `{ photoId, caption }` から LGTM を作る（1時間20枚まで。Workers AI の自動チェックで性的・暴力・差別に当たれば断る） |
| `POST /api/images/:id/copy` | コピー回数を数える（同じ人の同じ画像は日本時間の 1 日に 1 回。累計の `images.copy_count` と、週間ランキング `/ranking` 用の週ごとの `copy_weeks` に足す。週は日本時間の月曜〜日曜で `src/week.ts`。利用状況用に、経路（サイト・ストア版の拡張・ZIP 版の拡張・その他）ごとの日の数を `copy_sources` にも足す。経路は Origin ヘッダーで見分ける `src/copy-source.ts`） |
| `POST /api/images/:id/report` | 通報（別々の人から3件で非公開。サイト全体の通報が24時間で20件を超えたら、自動では隠さず管理者の確認を待つ） |
| `GET /api/photos/search?q=cat` | 使える写真を探す |
| `GET /api/uploads` | 自分の投稿（要ログイン） |
| `POST /api/uploads` | 画像を投稿（multipart: `file`, `caption`, `agree`。審査待ちで保存、1日10枚まで） |
| `DELETE /api/uploads/:id` | 自分の投稿を消す（通報で隠れ、管理者がまだ確かめていないあいだは 409） |
| `POST /api/admin/images/:id` | 審査（`{ action: approve\|reject\|hide\|restore\|delete }`、管理者だけ）。`{ action: "tags", tags: [...] }` でタグを直す |
| `GET /i/:id.webp` | 画像（公開中以外は投稿者と管理者だけ） |

各画像には `markdown`（`[![LGTM](画像)](詳細ページ)`）が付いています。

書き込みの API（GET 以外。`/api/auth/*` と `/api/csp-report` は除く）は、`Origin` がこのサイトか Chrome 拡張でなければ `403` を返します（`src/origin.ts`）。`Origin` の無いリクエスト（curl など）は通します。

### 回数の制限

1 つの IP（IPv6 は /64）あたりの回数です。超えると `429` と `Retry-After`（秒）を返します。数えるのは Cloudflare の Rate Limiting binding で、拠点ごとのおおよその数です（`void.config.ts` の `ratelimits`、`src/limits.ts`）。

| 対象 | 上限 |
| --- | --- |
| `GET /api/*`、`POST /mcp`（MCP サーバー） | 1 分 120 回 |
| `POST /api/images`、`POST /api/uploads` | 1 分 6 回 |
| ほかの `POST`・`DELETE`（コピーの記録、通報、審査など） | 1 分 30 回 |
| `POST /api/images` で新しく作る枚数 | 1 人 1 時間 20 枚、全員で 1 日 80 枚 |
| `POST /api/uploads` | 1 人 1 日 10 枚、全員で 1 日 50 枚 |

ログイン（`/api/auth/*`）も同じ決まりで数えます。画像（`/i/`）は数えません（GitHub の camo がまとめて取りに来るため）。全員での上限は、Images（月 5,000 変換）と Workers AI（1 日 10,000 ニューロン）の無料枠を使い切らないためのものです。

## MCP サーバー

`POST /mcp` は、AI エージェントが PR を承認するときに LGTM 画像を取るための MCP サーバーです（Streamable HTTP、状態なし、読み取り専用、ログイン不要）。本体は `src/mcp.ts`、使う人向けの説明はサイトの [/docs/mcp](https://lgtmkit.com/docs/mcp)（`/ai` からも転送）です。

```sh
claude mcp add --transport http --scope user lgtm https://lgtmkit.com/mcp
```

| ツール | 内容 |
| --- | --- |
| `get_lgtm_image` | おまかせで1枚（`query`・`caption` で絞り込み可） |
| `search_lgtm_images` | 写真の題名で探して最大10枚 |

プロトコルは 2026-07-28（`initialize` なし、毎回 `_meta` で版を送る）と、2025-03-26〜2025-11-25（`initialize` あり）の両方に答えます。セッションも SSE も使わないので、Durable Objects などは要りません。公開中の画像の一覧は Worker のメモリに5分持ち（`src/mcp-tools.ts`）、呼ぶたびに D1 を読まないようにしています。

公式の [MCP Registry](https://registry.modelcontextprotocol.io) に `io.github.j19015/lgtmkit` として載せています。中身はリポジトリ直下の `server.json` で、変えたら `version` を上げて main に入れると `.github/workflows/mcp-registry.yml` が出し直します。中身が同じなら飛ばして成功になり、version を上げずに中身を変えると失敗します。認証は GitHub の OIDC なので secrets は要りません。

## Chrome 拡張

`extension/` にあります。GitHub のコメント欄のボタン、右クリック、`Alt+Shift+L` から LGTM の Markdown を貼れます。使う人向けの説明はサイトの [/extension](https://lgtmkit.com/extension)、開発と公開の手順は [extension/README.md](../extension/README.md) です。

## GitHub Action

`action/` にあります（PR の Approve で LGTM 画像をコメントする composite Action）。使う人向けの説明はサイトの [/docs/github-action](https://lgtmkit.com/docs/github-action) と [action/README.md](../action/README.md) です。

- `action/VERSION` を上げて main に入れると、`.github/workflows/action.yml` が `action-v<版>` のリリースを作ります（拡張の ZIP のために「最新」にはしません）。
- GitHub Marketplace は「直下に `action.yml` がある公開リポジトリ」しか載せられないので、写しの [j19015/lgtmkit-action](https://github.com/j19015/lgtmkit-action) を置いています。写しの `.github/workflows/sync.yml` が6時間ごとに `action-v*` の最新リリースを見て、新しければ `action/` と `LICENSE` を写し、`v<版>` のタグとリリースを作り、`v1` のタグを動かします。写しは手で直さず、ここの `action/` を直します。急ぐときは写しの Actions で Sync を手で動かします。
- `action/` の中では、自分の置き場所（`action/`）を前提にしないでください（写しでは直下に置かれます）。`action.yml` の `name` は Marketplace の表示名です。
- Marketplace の版の一覧は、写しのリリースの画面で「Publish this Action to the GitHub Marketplace」に印を付けて出し直したときだけ増えます。使う人の多くは `@v1` なので、一覧が古くても動きは新しくなります。
- 写しの定期実行は、写しに 60 日動きがないと GitHub が止めます。止まっていたら写しの Actions で有効に戻します。

## 開発

Node.js 24.22 以上が必要です（`.nvmrc` は `24` なので、古い 24 系なら上げてください）。

```sh
npm install
npm run db:migrate   # ローカルの D1 にテーブルを作る
npm run dev          # http://localhost:5173
npm run typecheck
```

- ローカルで GitHub ログインを試すには、`.env` に `AUTH_GITHUB_CLIENT_ID` / `AUTH_GITHUB_CLIENT_SECRET`（Callback が `http://localhost:5173/api/auth/callback/github` の OAuth App）を入れます。
- ローカルの Images シミュレーターは `text()` / `draw()` を持たないため、開発中は文字なしの画像で保存されます。文字の仕上がりは本番で確かめます。
- スキーマを変えたら `npx void db generate` でマイグレーションを作り、コミットします。本番には `void deploy` が当てます。

## デプロイ

main に入ると GitHub Actions が `void deploy` を実行します。ジョブは `production` Environment（main だけが使える）で動きます。次の2つが必要です（`CLOUDFLARE_API_TOKEN` は Environment の secret、`CLOUDFLARE_ACCOUNT_ID` は秘密ではないのでリポジトリの secret に置いたまま）。

- `CLOUDFLARE_API_TOKEN`: Workers Scripts Edit（初回は Workers Admin 相当）、D1 Edit、Workers R2 Storage Edit を持つトークン
- `CLOUDFLARE_ACCOUNT_ID`

Worker の Secret に入れるものは、`production` Environment の secret に置きます。deploy.yml が毎回 Worker に入れます。値が無いときは警告を出して飛ばし、Worker の今の値を使います。

対象:

- `HASH_SALT`
- `AUTH_GITHUB_CLIENT_ID` / `AUTH_GITHUB_CLIENT_SECRET`: GitHub の OAuth App。Redirect URI は `https://lgtmkit.com/api/auth/callback/github`（旧 workers.dev のものも残してある）。無いあいだはログインできないだけで、他は動く

## 運用（監視・セキュリティ・検索）

稼働監視、CSP、依存の更新、IndexNow、D1 の戻し方などは [docs/operations.md](operations.md) にまとめています。項目の状態が変わったら、そこを直します。

## 投稿と審査

- 投稿は保存の前に Workers AI（`@cf/cloudflare/clef-flash`、`src/moderation.ts`）で自動チェックする。性的・暴力・差別の確率が高いものは保存せずに断り、気になる点（人の顔・キャラクター・個人情報・透かしなど）があるものは「要注意」として審査画面の先頭に出す。要注意の画像は報告 1 件で非公開になる。ローカル開発では AI を呼ばない。
- 投稿は審査待ち（`pending`）で保存し、管理者が `/admin` で公開する。管理者は `void.config.ts` の `ADMIN_GITHUB_IDS`（GitHub の数字の ID）で決める。
- 審査待ちでも、自動チェックが `ok` のものは「限定公開」にする（`src/present.ts` の `linkShareable`）。投稿した本人が `/me` や投稿直後の画面から Markdown をコピーして PR に貼れるよう、`/i/:id.webp` と `/p/:id` を URL を知っている人に見せる。ギャラリー・検索・`/api/images`・拡張・MCP・サイトマップには出さない。画像は `Cache-Control: public, no-cache` と `X-Robots-Tag: noindex` で返し、データセンターのキャッシュにも置かない（見送り・報告で隠したら、貼った先でもすぐ消えるように）。詳細ページは noindex。確認前の画像は報告 1 件で非公開になる。要注意（`flagged`）とチェック失敗（`error`）は、これまでどおり審査が済むまで本人と管理者だけが見られる。ローカルでは AI を呼ばないので、限定公開にはならない。
- 元の画像は保存せず、800×500 の WebP に作り直したものだけを R2 に置く。
- 報告が 3 件で自動で非公開（`hidden`）になり、`/admin` に出る。
- 利用規約は `pages/terms.tsx`。中身を変えたら `src/terms.ts` の `TERMS_VERSION` を上げる。

秘密の値は Worker の Secret に入れます（`npx void secret put HASH_SALT`）。

## タグ

ギャラリーのタグの列（猫・犬・かわいい など）と `?tag=` の絞り込みの仕組みです。

- 語彙は `src/tags.ts` の `TAGS` で決まっている。誰でも足せる自由なタグにはしない（荒らしの言葉が一覧に並ぶため）。
- Commons の写真は、作品名とカテゴリ名（隠しカテゴリを除く）に決まった語が「語として」入っているかで自動に付ける（`tagsFor()`）。猫・犬と小さな動物は「かわいい」、猫・犬・鳥・海の生き物は「動物」にもまとめる。
- 保存は `images.tags`（`" cat cute animal "` の形。表示と検索欄の言葉に使う）と、絞り込み用の `image_tags`（1 タグ 1 行、索引 `(tag, image_id)`）の 2 か所。書くのは `src/image-tags.ts` の `setImageTags()` だけで、1 回の batch で両方をそろえる。
- `images.tags` が null の画像（タグを入れる前の画像など）は、毎時の cron（`crons/collect.ts`）が 100 枚ずつ付ける。null の行だけを持つ部分索引 `images_tags_pending` で探すので、付け終わった画像は読まない。投稿の画像は空（タグなし）にする。
- 間違いは、管理者が詳細ページの「タグを直す」から直す（`POST /api/admin/images/:id` の `action: "tags"`）。cron は null の行しか触らないので、直したタグは上書きされない。
- 検索欄の言葉がタグの名前（「猫」「cat」「かわいい」など、`tagForTerm()`）なら、そのタグの付いた画像にも当てる。作品名が英語でない猫の写真も出せる。
- 決め方の例は `scripts/tags-check.mts`（`node --experimental-strip-types scripts/tags-check.mts`）。誤って付いた例を見つけたら、ここに足してから直す。
- 語を足す・決め方を変えたら、付け直したい画像の `images.tags` を null に戻せば次の cron で付け直る（管理者が直した分も消えるので、範囲に注意）。

## コミットとマージ

main の履歴は公開されるので、[Conventional Commits](https://www.conventionalcommits.org/ja/v1.0.0/) の形にそろえます。種類・範囲・例は [CONTRIBUTING.md](../CONTRIBUTING.md#commit-messages) にあります。

- PR は squash でマージし、PR のタイトルが main のコミットの1行目になります。タイトルは `feat: お気に入りを入れる` のように `種類(範囲): 説明` で書きます。`.github/workflows/pr-title.yml`（[amannn/action-semantic-pull-request](https://github.com/amannn/action-semantic-pull-request)）が形を確かめ、外れていると PR のチェックが赤くなります。タイトルを直すと再実行されます。GitHub の Revert ボタンで作った PR（`Revert "..."`）は `revert: ...` に直します。
- リポジトリの設定は squash だけを許し、コミットの既定を「Pull request title」（本文なし）にします。マージコミットと rebase は使いません。ルールセットで main へのマージに「Conventional Commits」のチェックを必須にし、形の外れたタイトルではマージできないようにします。これで GitHub の画面からマージしても、ブランチの途中のコミットや `Co-Authored-By` が本文に並びません。
- API でマージするときは、タイトルと本文を明示します（設定の既定に頼らない）。

  ```sh
  gh api -X PUT repos/j19015/lgtmkit/pulls/<n>/merge \
    -f merge_method=squash \
    -f commit_title="<PR のタイトル> (#<n>)" \
    -f commit_message="<任意: 1〜3 行の補足と Co-Authored-By などの trailer>"
  ```

- main はルールセット「Protect main」で守ります。PR 経由だけ（承認は 0 人）、必須チェックは `Conventional Commits` と `check`、履歴は一直線、削除と force push は禁止です。管理者も例外にしていません。ほかのチェック（CodeQL など）を必須にするときは、Settings → Rules → Rulesets で足します。
- 2026-12-15 より前のコミットは prefix なしの日本語です。公開済みの履歴は書き換えません（force push しない）。

## 開発ログ

開発の経緯（判断の理由、つまずき、スクリーンショット）を [`docs/devlog/`](devlog/README.md) に日付ごとに残しています。作業が終わったら、`docs/devlog/YYYY-MM-DD/<slug>.md` をテンプレートどおりに書いて PR に含めます。手順は [docs/devlog/README.md](devlog/README.md) にあります。

## README とリポジトリの見た目

- README は英語の [README.md](../README.md) と日本語の [README.ja.md](../README.ja.md) の2つです。片方を変えたら、もう片方もそろえます。
- README の「Add your own」の3枚は本番の `/i/:id.webp` をそのまま表示しています。非公開になったら差し替え、写真のクレジット（作品名・作者・ライセンス）も直します。先頭のスクリーンショット（`docs/images/extension-preview.jpg`）にはコアラ（WdP6FNLNVJ、CC BY 3.0）が写っているので、その画像を差し替えてもクレジットは残します。
- README の先頭のバナー（`docs/images/banner-light.png`・`banner-dark.png`）と、GitHub のソーシャルプレビュー（1280×640）は、どちらも `python3 scripts/social-preview.py`（Pillow と Inter・JetBrains Mono のフォントが要る。Linux のコンテナが楽）で作ります。ソーシャルプレビューは `docs/images/social-preview.png` をリポジトリの Settings → General → Social preview から上げます（API では設定できません）。マーク（緑の丸に肉球）は `public/favicon.svg` と `scripts/mark.py` に同じ形で書いてあり、拡張のアイコンと色と構成をそろえています。形を変えたら両方を直し、`python3 scripts/mark.py` で `public/apple-touch-icon.png` を作り直してから、バナーも作り直します。サイトの OGP 画像は `public/og.png` で別物で、`python3 scripts/og-image.py` で作ります。Slack はリンクの画像を正方形に切り抜いて小さく出すので、中身は中央の 630×630 の内側にまとめ、小さい文字は入れません。作り直したら `void.config.ts` の `og:image` の `?v=` を上げます（Slack や X は画像を URL ごとに覚えているため）。

- README の「構成」の図（`docs/images/architecture.png`・`architecture-dark.png`）は `docs/architecture.html` から作ります。[stack-diagram](https://github.com/caru-ini/stack-diagram) のテンプレート（kt-tech.blog・pawlulu と同じ）で、アイコンは Simple Icons と Lucide を埋め込んでいます。ブラウザか Playwright で開き、`.canvas` 要素をライトとダーク（`<html data-theme="dark">`）でそれぞれ 2 倍の解像度（2040×1600）で撮って差し替えます。キャンバスの大きさを変えるときは、`.canvas` と `svg.edges` の width/height と `viewBox` の 3 か所をそろえます。

## ライセンス表示

- コードは [MIT](../LICENSE) です。
- 写真のクレジットは各画像の詳細ページ（`/p/:id`）に出します。写真は Commons の各作品のライセンス、投稿画像は利用規約（`pages/terms.tsx`）に従い、MIT の対象外です。
- 文字のフォントは [Anton](https://fonts.google.com/specimen/Anton)（SIL Open Font License 1.1、`public/fonts/OFL-Anton.txt`）です。
