# 2026-12-15

## ログ

- [写真の種類を増やす（自動収集をカテゴリから取る）](more-photos.md)
- [検索の載り具合を確かめ、Zenn と X の紹介文を下書きする](search-console-and-promo.md): 静的ページは登録済み、画像の詳細は巡回待ち。紹介文は未投稿
- [サイトにお気に入りを入れる](favorites.md): カードと詳細に ☆、トップに列。ログインなしでブラウザに保存
- [確認前の投稿画像を、投稿した本人が PR に貼れるようにする](unlisted-pending.md): 自動チェックを通った確認待ちを限定公開に。ギャラリーなどに出るのは確認後
- [README のバナーとソーシャルプレビューを作り直す](repo-banner.md): 右の空きにレビュー画面の見本を置き、Gemini 案の賑やかさを方針の範囲で取り入れた
- [favicon とバナーのロゴを肉球にそろえる](brand-mark.md): 拡張のアイコンと同じマークにした
- [コミットログを Conventional Commits にそろえる](commit-convention.md): PR のタイトルを `feat:` などで始め、CI で確かめる
- [稼働監視・CSP の試験・IndexNow など、Web アプリの土台を点検する](web-baseline.md): 足りないものを洗い出し、一覧を docs/operations.md に置いた
- [MCP サーバーを公式の MCP Registry に載せる](mcp-registry.md): server.json を main に入れると Actions が出す
- [ペルソナで点検し直し、第2期の 1 回目を直す](ui-persona-batch1.md): 6 人のペルソナで 129 件。API の CORS、お気に入り、画面の色の切り替えをヘッダーへ など 19 件
- [第2期の 2 回目: 戻る・キーボード・作る・投稿](ui-persona-batch2.md): 戻ると「もっと見る」が消える、列の Tab、JS の前の押下、投稿の画像を縮める など 16 件
- [第2期の 3 回目: 説明・読み上げ・投稿の管理・MCP](ui-persona-batch3.md): お気に入りの説明、検索の日本語、ログインボタン、MCP の引数 など 26 件
- [第2期の 4 回目: API のエラーの形・お気に入りと最近の列・残りの P3](ui-persona-batch4.md): API の 404・405 を JSON に、llms.txt、おまかせの重複、お気に入りと最近の列 など 38 件（計 102/129）
- [あらゆる角度からセキュリティを点検する](security-audit-2.md): ほかのサイトから通報・作成を送らせる穴をふさぎ、通報での一括非公開・Commons の不適切な写真・CI の実行条件などを直した
- [Chrome ウェブストアで公開する](store-launch.md): 提出から約 18 時間で審査を通過。サイトの入れ方をストアに切り替えた
- [画像の構造化データにライセンスの3項目を出す](image-license-metadata.md): Search Console の画像メタデータの通知に対応。投稿画像は利用規約を指す
- [ブログ連載と Qiita の下書きを、本番の画面と構成図で作り直す](blog-v2.md): stack-diagram で構成図を描き README にも載せた。ダミー画像を本番の画面に差し替え
- [ペルソナで「使ってもらう工夫」を検証し、GitHub Action と初めての人向けの案内を作る](activation-personas.md): 6 人で 2 周。Approve で画像を貼る Action、`source=commons`、詳細ページの帯
- [英語圏の MCP 一覧に載せる準備と、Zenn の記事の下書き](mcp-directories.md): リモートの一覧の条件に合わせ、/docs/mcp から Glama の掲載ページへリンク
