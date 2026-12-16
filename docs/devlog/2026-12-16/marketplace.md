# GitHub Action を Marketplace に載せる

- 日付: 2026-12-16
- PR: #89、#（この PR）
- スレッド: GitHub Action を Marketplace に載せる

## ひとことで

PR の Approve で LGTM 画像を貼る GitHub Action を、GitHub Marketplace に「lgtmkit - LGTM image on approve」として載せました。使う人は `uses: j19015/lgtmkit-action@v1` と書けば動きます。

![Marketplace のページ](images/marketplace-listing.png)

## やったこと

- 17:50 Koki さんが「全部やってくれ」。提案の3番目（Marketplace への掲載）を始める。
- 17:55 Marketplace の条件を調べる。公開リポジトリで、直下に `action.yml` が1つあること、名前がほかの Action やユーザー名と重ならないこと、開発者規約への同意、2 段階認証。Action は `action/` にあるので、そのままでは載せられない。
- 18:05 写し用のリポジトリ `j19015/lgtmkit-action` の中身と、写しを追いかけるワークフロー（`sync.yml`）を作る。subagent にレビューさせ、5 件を直してから出す（下の「つまずき」）。
- 18:10 案内を `@v1` に切り替える PR #89 を下書きで出す。
- 22:05 Koki さんの Chrome でリポジトリ作成の画面を開き直し、Koki さんが作成を押す。写しに中身を入れ、GitHub 上のワークフローで `v1.1.0` と `v1` のタグとリリースを作る。
- 22:09 写しに `v1` ができたので PR #89 をマージ。`action-v1.1.1` が出たので写しの main を 1.1.1 にそろえる。
- 22:11 Koki さんが Marketplace の開発者規約に同意。カテゴリ（Code review、Utilities）などを入力し、Koki さんが「Publish release」を押して公開。

## 判断と理由

- **別リポジトリに写す形にした。** 似た Action（lazy-actions/lgtm-image-action、doarakko/action-lgtmoon、notarize/lgtm-gif）は、どれも Action 専用のリポジトリです。lgtmkit はサイトと拡張と同じリポジトリにあるので、正本は `action/` のままにして、写しを Marketplace に出しました。
- **写しは「中身ごと写す」にした。** 写しから `j19015/lgtmkit/action@<SHA>` を呼ぶだけの薄い Action にもできました。ただ、それだと Marketplace のページから中身（`post.sh`）が見えず、社内で許可を判断する人が確かめにくくなります。
- **写しは写し側から取りに行く。** 本体から写しへ push するには、トークンを secret に置く必要があります。写しが公開の本体を読みに行けば、写しの組み込みトークンだけで済み、新しい secret は要りません。代わりに、追いつくまで最大で 6 時間かかります。
- **案内は `@v1`（動くメジャー版のタグ）にした。** `actions/checkout@v4` と同じ形です。SHA で固定したい人向けに、リリースのページも案内しています。
- 名前は Marketplace で検索されやすいよう「lgtmkit - LGTM image on approve」にした。

## つまずき

- **リリースの一覧は新しい順ではなかった。** 最初は「リリース一覧の先頭の `action-v*`」を最新としていましたが、API は `extension-v0.3.0` を `action-v1.0.0` より前に返していました。拡張のリリースが増えると 1 ページ目から外れるおそれもあります。タグを読み、版の番号でいちばん大きいものを選ぶように直しました（subagent のレビューで見つかった）。
- **このセッションからはタグを push できなかった。** ブランチの push は通りましたが、タグの push は `HTTP 403` で切られました。ワークフローの手動実行（`workflow_dispatch`）も `Resource not accessible by integration` で止まりました。そこで、`sync.yml` を変えたときにも動くよう `push` を起動条件に足し、タグは GitHub 上のワークフローに作らせました。
- **Marketplace の版の一覧は、リリースの画面で手で出したときだけ増える。** 写しのワークフローが作るリリースは Marketplace に載りません。使う人の多くは `@v1` を使うので、動きは追いつきます。docs/development.md に書きました。
- **Chrome の取り違え。** Browser 2 が個人のアカウントと聞いていましたが、開くと仕事のアカウントでした。github.com の `meta[name=user-login]` で確かめ、Browser 1 に切り替えました。
- **`v1` はすぐには動かない。** 1.1.1 は Koki さんが画面から出したので、`v1` のタグはまだ 1.1.0（動きは同じ）を指しています。次の定期実行で 1.1.1 に動きます。
