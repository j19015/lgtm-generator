# コミットログを Conventional Commits にそろえる

- 日付: 2026-12-15
- PR: #（作成後に記入）
- スレッド: コミットログを綺麗に保つ仕組みを入れる

## ひとことで

main のコミットに `feat:` や `fix:` などの種類を付ける決まり（Conventional Commits）を入れました。main へは squash でマージし、PR のタイトルがそのまま履歴になるので、PR のタイトルの形を CI で確かめます。

## やったこと

- 01:57 Koki さんから「コミットログは見えるものなので綺麗に。prefix を付けるとか」と依頼。
- 02:00 今の履歴を確認。main の 51 件はすべて squash で、1行目は「日本語の説明 (#番号)」。prefix はなし。本文には、ブランチの途中のコミットがすべて並び、`Co-Authored-By` と `Claude-Session` が何度も繰り返されていた。
- 02:02 リポジトリの設定を確認。マージコミット・squash・rebase の3つとも許可。squash の1行目は「コミットが1つならそのコミット、2つ以上なら PR のタイトル」（`COMMIT_OR_PR_TITLE`）、本文は「全コミットのメッセージ」（`COMMIT_MESSAGES`）。
- 02:05 同じ仕組みの実例を調べ、[amannn/action-semantic-pull-request](https://github.com/amannn/action-semantic-pull-request) を選んだ。
- 02:10 `.github/workflows/pr-title.yml` を足し、CONTRIBUTING.md（英日）、docs/development.md、CLAUDE.md、PR テンプレートに決まりを書いた。

## 判断と理由

- **PR のタイトルだけを確かめる**: main へは squash で入るので、残るのは PR のタイトルだけ。ブランチの途中のコミットを commitlint と husky で縛る方法もあるが、依存が増えるうえ、squash で消えるものを確かめることになる。Vite や Excalidraw も、PR のタイトルを同じ Action で確かめている。
- **Action は SHA で固定**: ほかの workflow と同じく、タグの付け替えに備えて `@<SHA> # v6.1.4` で書いた。`pull_request_target` ではなく `pull_request` にして、権限は `pull-requests: read` だけにした。
- **説明は日本語のまま**: 種類（`feat` など）だけ英語にし、説明は今までどおり日本語で書く。句点で終えないことを CI で確かめる。最初は Vite にならって「英大文字で始めない」も入れたが、`README を直す` や `OGP 画像` のように英字の略語で始まる日本語の説明が既存の 51 件中 18 件あり、レビューで外した。範囲（scope）は任意で、縛らない。
- **squash の既定を「PR のタイトル」にする**: 今の設定だと、コミットが1つの PR はタイトルでなくコミットの1行目が使われ、CI で確かめたタイトルが履歴に残らない。本文も重複だらけになる。そこで squash だけを許し、既定を「Pull request title」（本文なし）にする。この作業環境からは変えられないので（下の「つまずき」）、Koki さんに画面で変えてもらう。
- **過去の履歴は書き換えない**: 公開済みの main を force push で書き換えると、フォークやリンクが壊れる。決まりは今日のコミットから適用する。

## つまずき

- 設定を API（`PATCH /repos/j19015/lgtmkit`）で変えようとしたら、作業環境の自動モードに止められた。リポジトリ設定は以前からプロキシでも 403 になるので、Koki さんの Chrome で変えてもらう。
- 外部の Action のリポジトリは `gh api` では読めなかった（この環境で許可されたリポジトリではないため）。`git ls-remote --tags` でタグの SHA を、`raw.githubusercontent.com` で README を読んだ。

## 次にやること

- Koki さんに、Settings → General の「Pull Requests」で、squash だけを許し、既定のメッセージを「Pull request title」にしてもらう。
- CI は赤くなるだけでマージは止めないので、ルールセットで main への「Conventional Commits」のチェックを必須にしてもらう。
