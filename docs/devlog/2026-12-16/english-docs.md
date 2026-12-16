# API・MCP・GitHub Action の説明を英語でも読めるようにする

- 日付: 2026-12-16
- PR: （このログを含む PR）
- スレッド: サイトを英語にも対応する

## ひとことで

開発者向けの説明（`/docs` 以下の4ページ）に英語版を足しました。英語版は `/en/docs/…` にあり、日本語版と同じ部品から作るので、片方だけ直し忘れにくい形です。MCP の公式一覧（MCP Registry）に載せている URL も英語版に替えました。

![英語版の MCP の説明](images/english-docs-mcp.png)

## やったこと

- 0:00 ごろ Koki さんが「日本語英語対応すべき？」と聞き、コーディネーターが順番を提案しました。最初に `/docs`、次にトップと詳細ページ、規約と投稿は後回しです。英語の MCP の一覧から来る人が最初に開くのが `/docs/mcp` だからです。Koki さんは「進めましょうか」と答えました。
- 0:05 実在の多言語サイトと、Google の案内を調べました（下の「判断と理由」）。
- 0:10〜0:40 実装しました。
  - `src/locale.ts`: 英語版のあるページの一覧（`EN_PAGES`）と、言語ごとの URL を作る関数
  - `components/i18n.ts`: `useLang()`。URL が `/en` で始まるかで言語を決めます
  - `pages/en/docs/*.tsx`: 日本語のページの部品をそのまま使い、`*.server.ts` で英語の title と description を付けます
  - 各ページの文言は `en ? 英語 : 日本語` で同じ場所に並べて書きます
  - ヘッダー、フッター、コピーのボタン、画面の色の切り替え、通知の「閉じる」も、英語のページでは英語にしました
  - `middleware/03.seo.ts`: `<html lang>`、`og:locale`、`hreflang`（ja・en・x-default）
  - sitemap、`/llms.txt`、README、`server.json` の `websiteUrl`（版を 1.0.1 に上げる）
  - ブラウザで `/mcp` を開いたときの転送先を変えました。ブラウザの言語の1番目が日本語なら `/docs/mcp`、それ以外は `/en/docs/mcp` です
- 0:45 Playwright で、英語のページに日本語が残っていないかを本文と `aria-label`・`title`・`alt` まで調べました。言語の切り替えで `#節` が保たれることと、英語のページの中を移っても英語のままなことも確かめました。
- 0:50 subagent にレビューを頼みました。日本語の文言が1文字も変わっていないことを、前後の版を比べて確かめてもらいました。指摘（共有画像の説明 `og:image:alt` が日本語のまま、`og:locale:alternate` が無い、など）を直しました。

## 判断と理由

- **言語は URL で分け、自動で転送しない。** Google の案内は「言語ごとに別の URL」「hreflang で伝える」「ほかの言語へのリンクを置く」「推測で自動転送しない」です。Googlebot は `Accept-Language` を送らずに米国から来るので、ブラウザの言語で中身を変えると英語版が検索に載りません。GitHub Docs（`/en/`・`/ja/`）、GitLab Docs（`/ja-jp/`）、Cloudflare Docs（`/ja-jp/`）も URL を分けています。
- **日本語は今の URL のまま、英語に `/en` を付ける。** 今までのリンクや検索の結果を壊さないためです。
- **x-default は英語。** 日本語の外から来た人には英語の方が読めるからです。
- **`/mcp` だけはブラウザの言語で転送する。** ここは説明の本体ではなく、MCP の URL をブラウザで開いた人を案内する入口です。英語の一覧から来る人が多いので、日本語を一番に望む人だけを日本語のページへ送ります。
- **言語の切り替えはページごと読み直す。** Void は `<html lang>` を最初の読み込みのときだけ入れるためです。ページの中で移ったときは、レイアウトで `document.documentElement.lang` を合わせます。
- **API のエラー文は日本語のまま。** 英語の説明には「日本語の説明」と書きました。API の応答を変えるのは別の話です。

## つまずき

- 文言を辞書（キーと訳）に分けると、リンクや `<code>` が混ざる文が書きにくくなります。そこで、日本語と英語の段落を同じ場所に並べて書きました。片方を変えたら、すぐ下にもう片方があります。
- 狭い画面では、`/docs` の左の一覧が横に流れて末尾が隠れます。言語の切り替えを一覧の最後に置くと見えないので、一覧の頭（「API・MCP」の横）に置きました。

## ブログに使えそうな話

- 「ブラウザの言語で自動に切り替える」は、検索エンジンから見えない。Google の案内と、GitHub Docs や GitLab Docs の URL の分け方
- MCP Registry の `websiteUrl` を英語版にした理由（一覧を見る人の多くは英語で読む）

## 関連

- Google 検索セントラル「多地域、多言語のサイトの管理」 https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites
- GitLab の日本語ドキュメントの作り方 https://about.gitlab.com/blog/how-we-built-and-automated-our-new-japanese-gitlab-docs-site/
