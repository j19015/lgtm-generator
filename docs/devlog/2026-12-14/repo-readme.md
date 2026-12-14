# README とリポジトリの見た目を整える

- 日付: 2026-12-14
- PR: #26
- スレッド: README とリポジトリの見た目を整える

## ひとことで

GitHub でリポジトリを開いた人が、何ができて、どう入れるかをすぐ分かるようにした。README を英語（README.md）と日本語（README.ja.md）に分け、開発者向けの説明は docs/development.md に移した。MIT の LICENSE、CONTRIBUTING、SECURITY、Issue フォーム、ソーシャルプレビュー画像もそろえた。

## やったこと

- 17:53 Koki さんから「README とか、リポジトリの見えるところの整備も」と依頼。
- 17:55 ライセンスが無いことに気づき、選択カードで聞く。Koki さんが MIT に決める。
- 18:00 README を書き直す。先頭に本番の LGTM 画像を3枚、使い方（サイト・拡張・MCP・API）、構成、開発、ライセンスの順。
- 18:05 ソーシャルプレビュー画像を Pillow で描き、生成スクリプトを `scripts/` に残す。
- 18:10 subagent にレビューさせ、指摘を直して PR #26 を出す。
- 18:05〜18:12 Koki さんの Chrome で設定画面を開き、Koki さんが保存を押す。About（説明・Website・Topics 11 個）、ソーシャルプレビュー、Wikis と Projects のオフ、非公開の脆弱性報告の有効化。最初に3タブを一度に開いたら「タブ開きすぎてわからん」と言われ、1画面ずつ開いて案内し直した。

## 判断と理由

- **README は英語が主、日本語版を別ファイルに。** GitHub で見つけてくれる人は日本語を読まないこともある。サイトは日本語のままなので、README.ja.md も同じ内容でそろえる。
- **開発の細かい話は docs/development.md に。** README は使う人の入口にして、API の一覧やデプロイの secrets はそちらに置いた。CLAUDE.md の参照先も変えた。
- **スクリーンショットの代わりに本物の LGTM 画像を並べた。** README の主役は画像そのもの。本番の `/i/:id.webp` をそのまま表示し、CC BY なので作品名・作者・ライセンス・加えた変更を下に書いた。
- **ライセンスは MIT（Koki さんが決めた）。** 写真（Commons の各ライセンス）、投稿画像（利用規約）、フォント（OFL）は対象外だと README に書き分けた。
- **ソーシャルプレビューはサイトの OGP 画像にそろえた。** 紙とインクに承認の緑。写真を使わず文字だけにして、AI っぽい飾りを避けた。

![ソーシャルプレビュー](images/repo-readme-social-preview.png)

## 2 回目: 使ってもらうための README に作り直す

18:15 Koki さんから「もっとみんなに使ってもらいたい。有名でよく使われているサービスをガンガン参考に」と追加の依頼。次の README を読んで、取り入れるものを決めた。

| 参考 | 取り入れたもの |
| --- | --- |
| [excalidraw/excalidraw](https://github.com/excalidraw/excalidraw) | 中央のバナー（ライト・ダークを `<picture>` で切り替え）、その下に一行の説明とリンクの列 |
| [astral-sh/uv](https://github.com/astral-sh/uv) | 先頭に結果が一目で分かる画像、「Highlights」の短い箇条書き、最後の FAQ |
| [refined-github/refined-github](https://github.com/refined-github/refined-github) | 拡張の入れ方を先頭近くに。スターや支援の一言 |
| [hayato-osh/copy-lgtm](https://github.com/hayato-osh/copy-lgtm)（同じ LGTM の拡張） | 使い方を「押す → 貼られる」の流れで見せる |
| [honojs/hono](https://github.com/honojs/hono) | バッジは数を絞る（ライセンス・拡張の版・デプロイの3つ） |

- 先頭は「Write でボタンを押す」「Preview で画像になる」の2枚を並べた。ストア用に撮った本番のスクリーンショットを切り抜いて使った。
- 「はじめかた」を入口ごとに 1〜4 に分け、どれもコピーして貼れる1行から始めた（curl と jq で Markdown をクリップボードへ、も足した）。
- 職場で貼ってよいか、クレジットは要るか、何を記録しているか、を FAQ に。使う前に迷うところを先に答える。
- 「自分の画像を足す」で投稿を誘い、最後にスターのお願いを1行だけ入れた。絵文字の見出しは使っていない。

## つまずき

- **About・Topics を API で書けない。** `gh api -X PATCH repos/j19015/lgtmkit` が `Repository settings writes are not permitted through this proxy.`（403）で止まる。Koki さんの Chrome で画面を開いて設定した。設定の案内は、タブを1つずつ開き、1回に押す場所を1つだけ伝えるほうが伝わる。
- **本番の画面をスクリーンショットできない。** クラウドの環境からも、Mac の作業用 VM からも lgtmkit.com に届かない（プロキシが 403）。README では画像を直接表示し、拡張のスクリーンショットはストア用に撮ったものを使った。
- **LICENSE に一文足すと MIT と判定されない。** 写真やフォントは対象外という文を LICENSE の末尾に足していたが、GitHub の判定（licensee）は本文の一致率で見るので「Other」になる。レビューで気づき、その文は README に移した。
- **README の全面書き換えは並行 PR とぶつかる。** #20・#21・#22 が README に追記している。先に入れてもらい、その追記を docs/development.md に移すことにした。

## ブログに使えそうな話

- 「README の主役は画像」: スクリーンショットより、生成物そのものを並べたほうが一目で伝わる。
- LICENSE は余計な文を足すと GitHub が MIT と認識しなくなる話。
- 公開リポジトリの体裁チェックリスト（About、Topics、ソーシャルプレビュー、LICENSE、CONTRIBUTING、SECURITY、Issue フォーム）。

## 関連

- PR #26
- GitHub のソーシャルプレビューの推奨サイズは 1280×640
