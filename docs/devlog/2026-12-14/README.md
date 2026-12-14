# 2026-12-14: 計画から MVP の公開、ユーザー投稿まで

深夜 1 時に計画を立て始め、その日の 15 時には本番でギャラリーが動き、GitHub ログインと投稿の機能が main に入りました。作業は Claude のプロジェクト機能で進め、計画、実装、トークン作成、既存サイトの調査を別々のスレッドが並行して受け持ちました。Koki さんは判断と、アカウントでしかできない操作（ボタンを押す、秘密の値を貼る）だけをしています。

## その日の流れ（JST）

| 時刻 | できごと |
| --- | --- |
| 01:18 | プロジェクト開始。Claude が始め方を 3 案出し、Koki さんが「MVP を Cloudflare で構築」を選ぶ |
| 01:20 | 開発リポジトリは既存の `j19015/lgtm-generator`（index.html 1 枚の静的版）に決まる |
| 01:24 | 4 ステップの計画に合意（MVP → ユーザー投稿 → Chrome 拡張 → 公開の仕上げ） |
| 01:26 | 「Cloudflare で完結」「AI っぽくない UI」の方針。構成は Void + D1 + R2 + Images に決定 |
| 01:38 | MVP の PR #3 を作成 |
| 13:33 | デプロイ用の Cloudflare トークンを、Koki さんの Chrome で作成直前まで準備 |
| 13:50 | secrets がそろい、PR のブランチから本番へ初デプロイ |
| 13:57 | 写真検索の Openverse が 429 を返す |
| 14:17 | Openverse は登録キーがあっても Workers から使えないと分かり、Wikimedia Commons に切り替え |
| 14:46 | PR #3 をマージ。MVP（ステップ 1）完了。旧 GitHub Pages を停止 |
| 14:48 | ステップ 2 へ。「画像が少なすぎる」 |
| 14:55 | 画像の自動収集を増やす PR #4 をマージ |
| 14:59 | シャッフルボタンと既存 LGTM サイトの調査を依頼（PR #6） |
| 15:07 | GitHub ログインと投稿・審査の PR #5 をマージ |
| 15:07 | 開発ログを残す方針が決まる（このフォルダ） |
| 15:09 | ペルソナを立てた UI の監査を始める。スマホのメニュー崩れなどを PR #11 で直す |
| 15:18 | 構成案 A（2 回目からはギャラリーを優先し、最近コピーした画像を出す）を Koki さんが選ぶ |

## ログ

- [計画と技術選定](plan-and-stack.md): 要件のヒアリング、4 ステップの計画、Void を選んだ理由
- [MVP を作って本番に出す](mvp.md): PR #3。Openverse の 429 と Commons への切り替え、CI でのつまずき
- [秘密の値は Koki さんが貼る](secrets-workflow.md): Cloudflare トークン、OAuth App、Actions secrets の準備の分担
- [画像を増やし、ログインと投稿を足す](login-and-upload.md): PR #4・#5・#7
- [投稿画像を Workers AI で自動チェックする](upload-moderation.md): PR #9
- [シャッフルと既存サイトの調査](shuffle-and-research.md): PR #6（別スレッドが記録）
- [ペルソナを立てて UI の課題を洗い出す](persona-ui-audit.md): PR #11。スマホのメニュー崩れ、最近コピーした画像
- [検索と SNS の土台、独自ドメイン、収益化の調べもの](seo-and-monetization.md): PR #10。lgtmkit.com を取得
- [Chrome 拡張を作る](chrome-extension.md): PR #12。浮かぶボタン、右クリック、ショートカット、入れ方のページ
- [ストアに出す準備とアイコンの作り直し](store-publishing.md): PR #14・#16・#17。2 回目からはストアへ自動で提出
- [GitHub Sponsors で支援を受け付ける準備](sponsors.md): PR #19。支援リンクは設定に URL を入れたときだけ出す
- [コピーしたら画像にスタンプを押す](copy-stamp.md): 押した画像の上で「コピーできた」が分かるように。詳細ページの画像も押してコピー
- [画面の色を自動・ライト・ダークから選べるようにする](theme.md): フッターの 3 択と拡張の設定。拡張は GitHub の画面の色に合わせる
- [リポジトリ名を lgtmkit に変える](rename-repo.md): PR #22
- [画像と API をキャッシュから返して、無料枠の消費を減らす](edge-cache-and-cost.md): PR #23。本番の利用量の見積もり、Cache API、`ORDER BY RANDOM()` をやめる
- [ギャラリーを言葉と文字で探せるようにし、開発者向けのページを作る](search-and-api-docs.md): 日本語でも探せる検索、事例を調べて作った `/docs` と `/llms.txt`（PR #21）
- [セキュリティを点検し、API に回数の制限を入れる](security-audit.md): PR #25。無料枠を使い切らせる穴を塞ぎ、ヘッダーを付ける
- [AI の承認にも LGTM 画像を添える MCP サーバー](mcp-server.md): `/mcp` と説明のページ `/docs/mcp`。MCP 2026-07-28 と古い版の両対応、公開 MCP の事例を参考に構成（PR #20）
- [拡張とサイトの読み込みを速くする](speed.md): 本番の実測、Void の先読み（SWR）、サムネイル、CSS とフォントのキャッシュ。拡張は前回の一覧をすぐ出す
- [README とリポジトリの見た目を整える](repo-readme.md): PR #26。英日の README、MIT、CONTRIBUTING・SECURITY、ソーシャルプレビュー
- [MCP と API の入口を見つけやすくし、コピーボタンを作り直す](docs-findability.md): ヘッダーに「API・MCP」、使い方に「サイトを開かずに使う」、アイコンつきのコピーボタン
- [開発ログを、ブログの連載と Qiita の記事にする](blog-series.md): kt-tech.blog の連載 8 回と、Advent Calendar 向けの Qiita 記事の下書き
- [押した後の遷移を滑らかにし、拡張の「入っています」を分かりやすくする](smooth-navigation.md): スクロールを保つ、押した直後の表示、View Transitions、拡張の版の案内
- [UI/UX の改善 146 件を洗い出し、第1弾の 16 件を直す](ui-batch1.md): 3 つの subagent で点検、docs/ui-backlog.md、404・本文へ移動・文字の濃さ
- [リロードのたびに動くトップを止める（UI 改善の第2弾 17 件）](ui-batch2.md): 最近コピーを Cookie でサーバー描画、CLS 0.09→0.001 未満、トースト・タップ領域・和文の改行
- [名前と言葉をそろえる（UI 改善の第3弾 29 件）](ui-batch3.md): lgtmkit への統一、規約の Cookie と問い合わせ、拡張と開発者向けのページ、日本時間

## この日に決まった方針

- Cloudflare だけで完結させる。外部のホスティングや DB は足さない。
- UI は紙とインクの 2 色に承認の緑を差す。グラデーション、大きな影、絵文字アイコンは使わない。
- 写真は CC0・パブリックドメイン・CC BY だけ。ライセンスはサーバーで取り直す。
- Web の調査はクラウド側の環境で行い、Koki さんのブラウザは使わない（危険なサイト対策）。
- 開発の経緯はすべて `docs/devlog/` に残す。
