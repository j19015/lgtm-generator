# ブログ連載と Qiita の下書きを、本番の画面と構成図で作り直す

- 日付: 2026-12-15
- PR: このログの PR
- スレッド: 開発ブログ連載と Qiita 記事

## ひとことで

Koki さんの「タイトルとかもダサい、全体的に違和感ある」を受けて、Qiita の下書きをタイトルから書き直しました。連載はタイトルを直し、ローカルのダミー画像を本番の画面に差し替えました。構成図を stack-diagram で描き、README にも載せました。

## やったこと

| 時刻（JST） | できごと |
| --- | --- |
| 17:24 | Koki さんから依頼。下書きの画像がローカルの見本（色の丸）のままだった。構成図は pawlulu と同じ道具で、LGTMeow などとの違いと強みも書く、スクショは本番で撮る |
| 17:26 | pawlulu・kt-tech.blog の構成図は [stack-diagram](https://github.com/caru-ini/stack-diagram) のテンプレートだと確かめた（kt-tech.blog の `docs/architecture.html`） |
| 17:28 | 似たサービスを調べ直した。前日の調査（shuffle-and-research.md）に、mcp-server-lgtm（手元でビルドして起動する MCP サーバー）を足した |
| 17:30 | Koki さんの Chrome で本番の画面を撮った（ギャラリー・作る・詳細・MCP・GitHub のコメント欄）。サイトはライトにして、カーソルとヘッダーは切り落とした |
| 17:35 | `docs/architecture.html` を書き、Playwright でライトとダークの PNG を撮った |
| 17:45 | Qiita の記事を書き直し、連載のタイトルと画像を直した |
| 17:55 | subagent のレビューで 27 件。リンク切れの画像、推測の理由、数字の取り違え、他サービスへの言い過ぎなどを直した |

![構成図](../../images/architecture.png)

撮り直した本番の画面は下記のとおりです（ブログと Qiita で使っています）。

| 画面 | 画像 |
| --- | --- |
| ギャラリー | ![ギャラリー](images/blog-v2-gallery.jpg) |
| つくる | ![つくる](images/blog-v2-create.jpg) |
| 詳細 | ![詳細](images/blog-v2-detail.jpg) |
| 詳細のクレジット | ![詳細のクレジット](images/blog-v2-detail-credit.jpg) |
| /docs/mcp | ![/docs/mcp](images/blog-v2-docs-mcp.jpg) |
| GitHub のプレビュー | ![GitHub のプレビュー](images/blog-v2-github-preview.jpg) |
| 投稿 | ![投稿](images/blog-v2-upload.jpg) |
| 自分の投稿 | ![自分の投稿](images/blog-v2-me.jpg) |

## 判断と理由

### 構成図は kt-tech.blog の HTML を土台にする

stack-diagram はスキルとして入れる道具ですが、出力は 1 枚の HTML です。kt-tech.blog の `architecture.html` から CSS とフォントをそのまま使い、ノードと線だけを差し替えました。ブログの図と見た目がそろいます。アイコンは npm の Simple Icons と Lucide から埋め込みました（CDN はクラウドの proxy で通らないため）。

### 強みは「入口が 4 つ（サイト・拡張・API・MCP）で同じ画像」「クレジット」「インストール不要の MCP」の 3 つ（3 つ目はあとで差し替え。「つまずいたこと」の最後を参照）

「無料・オープンソース」も候補でしたが、LGTMeow なども無料なので違いにはなりません。構成の節に回しました。他サービスについては、調べて分かった特徴だけを書くつもりでした（実際には「どれも入口は 1 つ」と書いてしまっていました。下記を参照）。

### 本番の画面は Koki さんの Chrome で撮る

このコンテナから lgtmkit.com には届きません。Koki さんの Chrome は管理者でログインしているので、ヘッダー（「審査」と名前）は切り落としました。GitHub のコメント欄では LGTM ボタンで Markdown を入れてプレビューを撮り、送らずに消しました。

## つまずいたこと

- Chrome の拡張から撮ったスクリーンショットは、縮小して撮るとファイルも縮小される。保存するものは等倍で撮った。
- 開発ブランチは前回の PR がマージ済みで、リモートに古い履歴が残っていた。main から作り直して force-with-lease で出した。

### 構成図で MCP を Edge Cache の後ろに描いていた

レビューで、`/mcp` はキャッシュのルールに無く、毎回 Void が答えると指摘されました。AI エージェントの線を Void に直接つなぎ直し、図を描き直しました。

### 似たサービスとの比べ方を直した

Koki さんに見てもらって、下記を直しました。

- LGTMeow にも、認証なしで使えるリモートの MCP サーバーがありました（[LGTMeow MCPの使い方](https://lgtmeow.com/docs/mcp)）。「どれも入口は 1 つ」と書いていたのは誤りでした。
- そのため、3 つ目の強み「インストール不要の MCP」は違いになりません。「AI が PR に合った画像を選べる検索ツールと、承認までを頼めるプロンプト」に差し替えました。MCP サーバー自体は AI を使わず、選ぶのは呼び出す側の AI です。
- ほかのサービスに無いものを並べると、ネガキャンに見えます。ほかのサービスは表で特徴を紹介するだけにして、LGTMKit の特徴は「〜できます」の形で書きました。1 つ目の強み「4 つの入口が同じ画像を共有する」は、LGTMKit の特徴として残しています。
- 「作る」の画面の写真が猫だと LGTMeow と重なるので、ペンギンで撮り直しました。

## 関連

- 構成図の作り方: [docs/development.md](../../development.md) の「README とリポジトリの見た目」
- 前回の記録: [2026-12-14/blog-series.md](../2026-12-14/blog-series.md)
