# lgtmkit の作業メモ（Claude 向け）

PR のレビューに貼る LGTM 画像を、誰でもクリック1回で Markdown としてコピーできる公開 Web アプリ。
構成と開発手順は docs/development.md、Void の使い方は AGENTS.md（`node_modules/void/docs/`）を見る。

## 守ること

- Cloudflare で完結させる（Koki さんの方針）。外部のホスティングや DB を足さない。
- Cloudflare にある `uchinoko-` で始まるリソースは別アプリ（pawlulu・uchinoko.day）、`kt-tech-blog` 系はブログのもの。変更、削除、流用をしない。このアプリのリソースは `lgtm-generator` で始まる名前にする（リポジトリは `j19015/lgtmkit` に改名したが、Worker・D1・R2 の名前は変えない。変えると別物として作り直しになる）。
- お金のかかる設定（Workers Paid、Images Paid など）は Koki さんの OK を取ってから行う。Images の無料枠は月 5,000 変換で、超えると生成が失敗するだけで課金はされない。
- 写真は Wikimedia Commons から、改変と再配布が許されたライセンス（CC0・パブリックドメイン・CC BY）だけを使う。BY-SA と ND、肖像権などの注意書き（Restrictions）付きは使わない。CC BY の作品は、詳細ページに作品名・作者・ライセンス・加えた変更を必ず出す。ライセンスは画面から送られた値を信じず、サーバーで Commons から取り直す。
- Openverse は Workers からの通信を登録キーがあっても 429（error 1015）で止めるので使えない（2026-12-14 に確認）。
- 画像に載せる文字は `src/captions.ts` の決まった中から選ぶ。自由入力にすると荒らしの文字を載せられるので、入れるならログイン（ステップ2）の後にする。
- IP アドレスは保存しない。連投の制限と通報の重複には、ソルト付きのハッシュだけを使う。

- コミットと PR のタイトルは Conventional Commits（`feat:` `fix:` `docs:` `chore:` など、説明は日本語でよく、句点で終えない）にする。main へは squash で入り PR のタイトルがそのまま履歴に残る（CI の PR title が確かめる）。API でマージするときは `commit_title` に「PR のタイトル (#番号)」を渡す。公開済みの履歴は書き換えない。詳しくは docs/development.md の「コミットとマージ」。
- 作業が終わったら、開発ログを `docs/devlog/YYYY-MM-DD/<slug>.md` に書いて PR に含める（Koki さんがブログにする）。書き方とテンプレートは `docs/devlog/README.md`。秘密の値は書かない。

## UI

- 洗練されて使いやすく、AI が作ったように見えないデザインにする（Koki さんの希望）。紙（#f4f2ec）とインクの2色に、承認の緑を差し色に使う。グラデーション、大きな影、絵文字のアイコンは使わない。
- 文言は日本語で、短く、です・ます調。
- README は英語の README.md と日本語の README.ja.md の2つ。片方を変えたら、もう片方もそろえる。開発の細かい話は docs/development.md に書く。

## 開発のこつ

- Node.js 24.22 以上が必要。古い Node だと `npm install` の postinstall（`void prepare`）が失敗する。
- ローカルの Images シミュレーターは `text()` / `draw()` を持たないので、文字なしの画像で保存される（`src/lgtm.ts`）。文字の位置や大きさを変えたら、本番で実物を開いて確かめる。
- `routes/` で `_` から始まるファイルはルートにならない。開発用のルートは `xxx.dev.ts` にする。
- `void.config.ts` の `auth.providers` に `github` を書かない。Secret が無いと全ページが 500 になる。GitHub は `auth.ts` で、値があるときだけ足している（`auth.providers: []` は設定エラーになる）。
- Worker の Secret を増やすときは `env.ts` にも宣言する。`void secret put` は宣言の無い名前を受け付けず、deploy.yml の Sync secrets が失敗する。
- 公開の GET は `middleware/00.edge-cache.ts` で Cache API に置く（ルールは `src/edge-cache.ts`）。画像を公開から外す処理を足したら `forgetImage()` を呼ぶ。中身がホストやログインで変わる応答はルールに足さない。
- D1 は「読んだ行数」で無料枠を使う。`ORDER BY RANDOM()` や式での並べ替えは全行を読むので避け、`src/sample.ts` を使う。SQL の重さは本番 D1 に読み取りの SQL を流して `meta.rows_read` で確かめる（`EXPLAIN QUERY PLAN` も見る）。
- `void/ai` を読み込むファイルを画面（`.tsx`）から import しない。画面で使う名前や型は `src/moderation-labels.ts` のように分ける。
- ローカルで投稿や審査を試すときは、`auth.ts` の `emailAndPassword` を一時的に有効にして `/api/auth/sign-up/email` でユーザーを作り、`npx void db execute` で `account` に `providerId='github'`・`accountId='51984968'` の行を足すと管理者になれる。

- Chrome 拡張は `extension/`（ビルドなし）。権限を足すとストアの審査と利用者の確認が重くなるので、`<all_urls>` などは足さない。接続先を変えるときは `lib/config.js` と `manifest.json` をそろえる。拡張の動作は Playwright で `--load-extension` して確かめられる（GitHub の画面は `context.route` で差し替える）。
- 拡張の `version` を上げて main に入れると GitHub Releases に ZIP が出る。サイトの `/extension` はいつも最新のリリースを指す。`CWS_*` の Variables があれば、同じ ZIP を Chrome ウェブストアにも提出する（手順は `extension/PUBLISHING.md`）。

## 計画

1. MVP: 外部 API の写真＋LGTM 文字の一覧、ワンクリックで Markdown コピー（このリポジトリの最初の版）
2. ユーザー投稿: GitHub ログイン（Void の Better Auth）、R2 保存、規約・通報・公開前チェック
3. Chrome 拡張: GitHub の PR 画面にボタン、コメント欄へ Markdown を挿入（`/api/images` を使う）
4. 公開の仕上げ: お気に入り、検索・タグ、OGP、独自ドメイン、ウェブストア公開
