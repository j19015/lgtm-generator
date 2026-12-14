# AI の承認にも LGTM 画像を添える MCP サーバー

- 日付: 2026-12-14
- PR: （この PR）
- スレッド: AI レビューで LGTM 画像を使える MCP を作る

## ひとことで

`https://lgtmkit.com/mcp` に MCP サーバーを足しました。Claude Code などの AI エージェントが PR を承認するとき、LGTM 画像の Markdown を取ってコメントに貼れます。`claude mcp add` を1行実行すれば使え、ログインもキーもいりません。使い方は `/docs/mcp` にまとめ、API の説明（`/docs/api`）と同じ枠に並べました。

## やったこと

| 時刻（JST） | できごと |
| --- | --- |
| 17:31 | Koki さん「AI にレビューさせて承認させるのはいいんだけど味気ない。MCP 経由とかで使わせるのは難しい？」 |
| 17:31 | 既存の Worker に `/mcp` を足す案で「おk」 |
| 17:34 | Koki さん「お金は追加でかからない？ちゃんとコストは気にしていきたい」。状態を持たない作りにして、無料枠の中に収まることを確かめる |
| 17:35 | MCP の最新の仕様を調べる。2026-07-28 版で大きく変わっていた（後述） |
| 17:40 | `src/mcp.ts`（プロトコル）、`src/mcp-tools.ts`（D1 の検索）、`routes/mcp.ts`（入口）を実装 |
| 17:45 | curl と MCP の公式 TypeScript SDK（1.32.2）で、新旧の両方の版を確かめる |
| 17:48 | 導入方法のページ `/ai` を作り、スマホで横にはみ出す箇所を直す |
| 17:50 | Koki さん「subagents とかでレビューさせなよ」。別の Claude にレビューさせ、指摘を直す（後述） |
| 17:56 | Koki さん「API とか MCP とか公開するなら、同じようにしてるプロダクトを参考にしつつページとか使い方整備してね」「自分だけで決めないこと」 |
| 18:00 | 公開 MCP の説明ページを調べ、API の説明を作っているスレッドと事例を持ち寄る。構成を3案にして、Koki さんが A（`/docs` にまとめる）を選ぶ |
| 18:20 | `/docs/mcp` を作り、`/ai` は転送にする。検索の言葉の扱いをギャラリーと API にそろえる |

### ツール

| 名前 | 内容 |
| --- | --- |
| `get_lgtm_image` | おまかせで1枚。英語のキーワード（`cat` など）と文字（`SHIP IT` など）で絞り込める。合うものが無ければ、おまかせの1枚を返す |
| `search_lgtm_images` | 写真の題名で探して最大10枚。AI が文脈に合う1枚を選ぶ |

あわせて、プロンプト `approve_with_lgtm` を1つ用意しました。Claude Code では `/mcp__lgtm__approve_with_lgtm` として、レビューから承認までを決まった手順で頼めます。

サーバーの `instructions` には「承認するときは get_lgtm_image を呼び、Markdown をそのまま最後に貼る。Markdown は変えない（詳細ページへのリンクが写真のクレジットになるため）」と書きました。CC BY の表示義務を、AI が Markdown を書き換えて壊さないようにするためです。

![/docs/mcp のページ（PC）](images/mcp-server-desktop.png)

## 判断と理由

- MCP サーバーは既存の Worker の中に、状態を持たない形で作りました。Cloudflare の MCP の例は Durable Objects（`McpAgent`）を使うものが多いですが、このサーバーは画像を1枚返すだけで、会話の状態がいりません。1回の POST に1回の JSON で答えるだけにしたので、Durable Objects も KV も SSE の常時接続も使いません。D1 は5分に1回まとめて読むだけです。Koki さんがコストを気にしていたこともあり、この形にしました。
- 追加の費用はかからない見込みです。Workers の無料枠は1日10万リクエスト、D1 は1日500万行の読み取りです。公開中の画像の一覧を Worker のメモリに5分だけ持ち、選ぶのと絞り込むのは JS で行うので、D1 を読むのはインスタンスごとに5分に1回です（レビューの指摘で直しました。後述）。有料プランにしていなければ、無料枠を超えても課金はされず失敗するだけです。さらに、並行していたセキュリティ点検（PR #25）で、`/mcp` も API の読み取りと同じく 1 つの IP あたり 1 分 120 回までに数えるようになりました。
- 公式の SDK は使わずに書きました。公式の `@modelcontextprotocol/sdk` は Node 向けの部品が多く、Worker に入れると重くなります。ツール2つとプロンプト1つなら JSON-RPC を直接書いても200行ほどで済み、仕様のどの版に答えるかも自分で決められます。
- ログインはいらず、読み取りだけです。返すのは公開の `/api/images` と同じものだけです。キーワードは保存しません。
- 検索の言葉の扱いは、並行して作られたギャラリーの検索（`/api/images` の `q`）とそろえました。作品名・作者・投稿者・文字を対象に、英数字は語の頭から、日本語は部分一致で比べ、「猫」「海」などは英語にも広げます。D1 の LIKE ではなく、メモリに持った一覧に同じ規則を JS で当てています。

### 説明のページは公開 MCP の事例にならう

Koki さんから「同じようにしているプロダクトを参考に」「自分だけで決めない」と言われ、公開のリモート MCP の説明ページを調べました。

| 事例 | 参考にしたところ |
| --- | --- |
| [Svelte](https://svelte.dev/docs/mcp/remote-setup) | ドキュメントの左ナビの中に置く。冒頭に URL と「記録しない」の一言、クライアントごとに見出しと設定、最後に「その他」 |
| [Linear](https://linear.app/docs/mcp) | URL、クライアント別の設定、使い方の例（プロンプト）、FAQ の順 |
| [ClickHouse](https://clickhouse.com/docs/en/use-cases/AI/MCP/remote_mcp) | 頼み方の例とツールの対応、読み取り専用などの制限を書く |
| [Context7](https://context7.com/docs/installation) | エージェントへの頼み方をコピーできる形で出す。左ナビに Installation・API が並ぶ |

API の説明を作っていたスレッドも Unsplash と GIPHY を調べていて、どれも「開発者向けドキュメントの中に API と MCP を並べる」形でした。そこで「A: `/docs` にまとめる」「B: 別々のまま見た目だけそろえる」「C: 紹介と詳しい手順を分ける」の3案にし、Koki さんが A を選びました。左ナビやコード例などの共通の部品は API 側が作り、MCP 側はその上に `/docs/mcp` を載せています。

## つまずき

### MCP の仕様が 2026-07-28 版で大きく変わっていた

作り始める前に仕様を確かめると、2026-07-28 版で次のように変わっていました。

- `initialize` の手順が無くなり、毎回のリクエストの `_meta` に `io.modelcontextprotocol/protocolVersion` を載せる
- セッション（`Mcp-Session-Id`）と、GET で開く SSE の常時接続が無くなった
- サーバーは `server/discover` を必ず持つ
- POST には `MCP-Protocol-Version`・`Mcp-Method`・`Mcp-Name` のヘッダーが必須で、本文と食い違えば 400（`-32020`）
- 結果には `resultType: "complete"` を付ける

一方で、手元の Claude Code や公式 SDK（1.32.2）は、まだ `initialize` から始める古い版（2025-06-18 など）で話してきます。そこで、`_meta` に版があれば新しい版として、無ければ古い版として答える「両対応」にしました。状態を持たない作りは新しい版の考え方そのままなので、古い版のときもセッション ID を出さずに済みます。

```
$ curl ... -d '{"jsonrpc":"2.0","id":9,"method":"tools/list","params":{"_meta":{"io.modelcontextprotocol/protocolVersion":"1900-01-01"}}}'
{"jsonrpc":"2.0","id":9,"error":{"code":-32022,"message":"Unsupported protocol version","data":{"supported":["2026-07-28","2025-11-25","2025-06-18","2025-03-26"],"requested":"1900-01-01"}}} 400
```

### Claude Code そのものでは試せなかった

クラウドの作業環境の Claude Code はサインインしていないため、`claude -p` で実際に承認コメントを書かせる確認はできませんでした。`claude mcp add` で登録できることと、Claude Code と同じ公式 SDK のクライアントで接続、ツール一覧、呼び出し（`outputSchema` の検証を含む）、プロンプトが通ることまでを確かめています。本番に出たら、手元の Claude Code で確かめます。

### スマホで横にはみ出した

コマンドの `<pre>` は折り返さないため、グリッドの子が中身の幅に引っぱられてページ全体が横にはみ出しました。グリッドの列を `minmax(0, 1fr)` にして直しました。CLAUDE.md に足す1行は文章なので、折り返すようにしています。

### subagent のレビューで見つかったこと

Koki さんの「subagents とかでレビューさせなよ」を受けて、PR を別の Claude（subagent）にレビューさせ、次を直しました。

- 呼ぶたびに `ORDER BY RANDOM()` と `LIKE '%…%'` で公開中の行をすべて読んでいた。AI がくり返し呼ぶと D1 の無料枠を使い切り、サイト全体が止まりうる。公開中の一覧をメモリに5分持つ形に変えた
- `/ai` の見本の写真にクレジットへのリンクが無かった（CC BY の表示義務）。詳細ページへのリンクにした
- 新しい版のヘッダーなのに `_meta` に版が無いものを、古い版として受けていた。400（`-32020`）で断るようにした
- 断ったときに返す対応版の一覧から古い版を選び直したクライアントを、また断っていた。`_meta` で古い版が来ても答えるようにした
- 本文の大きさに上限が無かった。64KB を超えたら 413 にした
- 使えない localhost の Origin を許していた。外した

### /admin とクラス名がぶつかった

並行して UI を点検していたスレッドが、`/ai` の見出しや本文が灰色で小さく、横に並んで崩れているのを見つけました。`pages/style.css` には `/admin` の自動チェックの表示用に `.ai` が既にあり、ページの外枠の `.ai` と同じ名前だったためです。ページ側のクラスを `agent` で始まる名前に変えました。最初のスクリーンショットで見出しが薄く見えていたのも、これが原因でした。

## ブログに使えそうな話

- 「AI の承認は味気ない」という一言から MCP サーバーへ。AI に LGTM 画像を貼らせる、という題材の面白さ
- MCP 2026-07-28 版の「状態を持たない」変更と、古い版との両対応を200行で書く話
- Durable Objects を使わず、無料枠に収まる MCP サーバー
- 承認コメントの見本（下の図）
- 自分で書いたコードを別の Claude にレビューさせると、無料枠を使い切る経路が見つかった話

![/docs/mcp のページ（スマホ）](images/mcp-server-mobile.png)

## 関連

- [MCP 2026-07-28 の変更点](https://modelcontextprotocol.io/specification/2026-07-28/changelog)
- [Streamable HTTP（2026-07-28）](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http)
- [バージョンと互換性（2026-07-28）](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning)
- [Codex の MCP 設定](https://developers.openai.com/codex/mcp)
