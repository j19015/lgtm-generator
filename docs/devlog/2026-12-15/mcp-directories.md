# 英語圏の MCP 一覧に載せる準備と、Zenn の記事の下書き

- 日付: 2026-12-15
- PR: （この PR）
- スレッド: ペルソナで活性化策を検証する

## ひとことで

ペルソナでの検証（[activation-personas.md](activation-personas.md)）を受けて、Koki さんが「英語の MCP 一覧に載せる」「Zenn に Claude Code の Approve に画像を付ける記事を出す」を決めた。一覧の条件に合わせて、/docs/mcp に Glama の掲載ページへのリンクを足した。

## やったこと

- 23:57 Koki さんが、英語の MCP 一覧への掲載と Zenn の記事（下書きまで。公開は Koki さん）に OK。Marketplace 用の別リポジトリは、Action が使われてからにする。
- 一覧の決まりを読んだ。
  - [awesome-mcp-servers](https://github.com/punkpeye/awesome-mcp-servers) は「自分で入れて動かすもの」の一覧で、URL だけのリモートのサーバーは [awesome-remote-mcp-servers](https://github.com/punkpeye/awesome-remote-mcp-servers) に出す、と書いてある。lgtmkit はリモートなので後者に出す。
  - 後者の条件: 公開の URL で `initialize` に答える、誰でも使える、Glama の connector に載っている（バッジが必須）、**自分のサイトから Glama の掲載ページへリンクしている**（GitHub の README は数えない）、PR を出すアカウントがリポジトリにスターを付けている。
- Glama にはもう載っていた（`io.github.j19015/lgtmkit`、公式の MCP Registry から取り込まれた）。ツールの説明の点数は A（3.8/5.0）、稼働は正常。
- /docs/mcp の「よくある質問」に「動いているか、どこで確かめられますか」を足し、Glama の掲載ページへリンクした（MCP Registry は人が読む画面が無く JSON の API なので、名前だけ書いた）。リンクのためだけの文にせず、使う人が確かめられる情報として置いた。
- Zenn の記事「Claude Code の Approve に、LGTM 画像を付けてみる」を書いた（MCP の 1 行と、GitHub Action の 2 通り。`GITHUB_TOKEN` での Approve ではワークフローが動かない件も）。下書きは project files の `lgtm-promo/zenn-approve-recipe.md`。
- 一覧への PR を出した（[punkpeye/awesome-remote-mcp-servers#8594](https://github.com/punkpeye/awesome-remote-mcp-servers/pull/8594)、Developer Tools の Launch Ready と Loadster の間に 3 行）。フォークと最後の「Create pull request」は Koki さんが押した。Zenn の記事は非公開の下書きとして保存した（公開は Koki さん）。

## 判断と理由

- **バッジの画像は載せず、文字のリンクにした**。glama.ai の画像を読むと CSP の `img-src` を広げることになり、見た目も紙とインクの方針から外れる。条件は「リンクしていること」なので文字で足りる。
- **載せる区分は Developer Tools**。PR のレビューで使う道具なので。

## つまずき

- 最初は awesome-mcp-servers に出すつもりだったが、決まりを読むとリモートのサーバーは別の一覧だった。出す前に CONTRIBUTING を読んで気づけた。

## ブログに使えそうな話

- PR を開くと CI が「サイトから Glama へのリンクを見せてね」というコメントを必ず 1 回付ける（失敗ではなく、全員に出る案内）。項目の書式やバッジに問題があるときは、それぞれ別のコメントが付く仕組み。
- 一覧ごとに条件がかなり違う。awesome-remote-mcp-servers は CI がエンドポイントに `initialize` を送って確かめ、Glama のバッジとサイトからのリンクを求める。公式の MCP Registry に載せておくと、Glama には自動で取り込まれていた。

## 関連

- [awesome-remote-mcp-servers の CONTRIBUTING](https://github.com/punkpeye/awesome-remote-mcp-servers/blob/main/CONTRIBUTING.md)
- [awesome-mcp-servers の CONTRIBUTING](https://github.com/punkpeye/awesome-mcp-servers/blob/main/CONTRIBUTING.md)
- [Glama の lgtmkit](https://glama.ai/mcp/connectors/io.github.j19015/lgtmkit)
- 前の作業: [activation-personas.md](activation-personas.md)（PR #74）
