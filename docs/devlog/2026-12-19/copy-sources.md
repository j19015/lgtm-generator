# コピーを経路ごとに数える

- 日付: 2026-12-19
- PR: #102
- スレッド: 使用ログから利用状況を確かめる

## ひとことで

コピーの回数を、サイト・ストア版の拡張・ZIP 版の拡張・その他に分けて、日ごとに数えるようにしました。拡張がコピーを知らせるときにブラウザが付ける Origin ヘッダーで見分けるので、拡張は変えていません。今入っている古い版の拡張の分も、そのまま数えられます。

## やったこと

- 12-18 23 時ごろ: Koki さんの「使用ログとかみてほしい」で、12-16 からのログを集計しました。D1 のコピー数と、Cloudflare の GraphQL（Web Analytics とゾーンのリクエスト）を使いました。
  - コピーは 119 回から 148 回に増えましたが、増えた分はすべて Koki さんの端末からでした。
  - 日本の Windows の Chrome から、拡張の選ぶ画面らしい読み込み（`/api/images`・`/api/images/random` と縮小画像 30 枚、ページ本体なし）が 1 回ありました。貼るところまでは進んでいません。
  - `/mcp` へのアクセス約 2,000 回は、ほぼすべて MCP 一覧サイトの監視ボットでした。GitHub Action からの呼び出しは 0 回でした。
- このとき、コピーがサイトから来たのか拡張から来たのかが分からないことに気づきました。コピーの数（`images.copy_count`・`copy_weeks`）は経路を持っていません。ゾーンのログの User-Agent でも、同じ Chrome から来るサイトと拡張は見分けられません。
- 12-19 22 時ごろ: Koki さんの OK をもらい、`copy_sources`（日本時間の日付・経路・回数）を足しました。

## 判断と理由

- **拡張に印を付けさせず、Origin ヘッダーで見分ける。** 拡張の service worker や拡張のページから `fetch` すると、ブラウザは `Origin: chrome-extension://<拡張の ID>` を付けます（[Chromium の拡張フォーラム](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/AlpwfYIy25A)、[Chrome の文書](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests)）。サイトの書き込み API は、ほかのサイトから呼ばせないために、すでにこのヘッダーを確かめています（`src/origin.ts`）。`?via=ext` のような印を拡張に付けさせる方法もありますが、それだと版を上げてストアの審査を待つ必要があり、古い版の分も数えられません。
- **ストア版と ZIP 版を分ける。** 2 つは拡張の ID が違います。ストアのユーザー数はダッシュボードでしか見られないので、ストア経由で実際に貼られた数が分かるのは役に立ちます。
- **日ごとにする。** `images.copy_count` は累計で、時刻を持っていません。日ごとにすれば、告知の後に増えたかどうかを見られます。行は 1 日に多くて 4 行なので、消さずに残します。
- **数えるのは、1 日 1 回の判定（`copy_marks`）を通ったコピーだけ。** 累計や週間ランキングと数が合うようにするためです。同じ人が同じ日に同じ画像をサイトと拡張の両方でコピーしたときは、先の経路だけが数えられます。
- 画面には出しません。D1 に SQL を流して見ます。

## つまずき

- このコンテナからは本番の `lgtmkit.com` に届かないので、Playwright で拡張を読み込み、`context.route` で `lgtmkit.com` への POST を受け止めて確かめました。拡張のページからの POST には `chrome-extension://<ID>` が付き、GET には付きませんでした。

## 見方

```sql
SELECT day, source, copies FROM copy_sources ORDER BY day DESC, source;
```

`site` はサイトの画面、`ext` はストア版の拡張、`ext-zip` はほかの ID の拡張（ZIP 版や開発中のもの）、`other` は Origin の無い呼び出し（curl など）です。
