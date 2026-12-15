# 稼働監視・CSP の試験・IndexNow など、Web アプリの土台を点検する

- 日付: 2026-12-15
- PR: #54
- スレッド: Web アプリの安定性と知名度を総点検する

## ひとことで

「落ちたら気づける・攻撃に強い・見つけてもらえる」の3つで、今の lgtmkit.com に足りないものを洗い出し、コードで直せるものを入れました。15 分ごとの稼働監視、CSP の試験運用、security.txt、依存の自動更新と CodeQL、新しい画像を Bing などへすぐ知らせる IndexNow です。一覧は `docs/operations.md` に残し、今後はそこで状態を管理します。

## やったこと

- 01:50 Koki さんの依頼「SEO・ページ速度・セキュリティを含め、Web アプリとして安定性と知名度を上げるのに必須なことは何でもやる」。UI の不具合は別スレッドの担当なので、ここでは扱わない。
- 01:55 これまでの対応を読み直した。SEO と計測（PR #10・#46）、セキュリティ点検（PR #25）、キャッシュ（PR #23）、速さ（PR #30・#41）は済んでいる。
- 02:00 Lighthouse 13.8 をローカルで主なページに流した。アクセシビリティ・ベストプラクティス・SEO はほぼ 100。PageSpeed Insights の API はキー無しだと 1 日の上限に当たっていて、本番は測れなかった。
- 02:05 足りないものを洗い出した（下の表）。
- 02:10 実装と確認。CSP の Report-Only を全ページで Playwright で開き、違反が 0 件なのを確かめた。IndexNow で読む SQL は、本番 D1 で `rows_read` が 1、`EXPLAIN QUERY PLAN` で索引 `images_status_created` を使うのを確かめた。

| 見つけた穴 | 入れたもの |
| --- | --- |
| 本番が落ちても誰も気づかない | `uptime.yml`: 15 分ごとにトップ・API（D1）・画像（R2）・sitemap を確かめ、落ちたら Issue を立てる |
| CSP がスクリプトの読み込み先を絞っていない | Report-Only の CSP と、違反を受ける `/api/csp-report` |
| 脆弱性の連絡先が機械で読めない | `/.well-known/security.txt`（RFC 9116） |
| 依存の古さ・コードの危険に気づく仕組みが無い | Dependabot（週 1 回、まとめて 1 PR）と CodeQL |
| 新しい画像が Bing に載るまで巡回を待つしかない | IndexNow（毎時の cron と審査の API から送る） |
| 応答に `X-Powered-By: Void` が付く | 消した |

## 判断と理由

- **監視は GitHub Actions の定期実行にした。** Cloudflare の Health Checks は有料プラン（Pro 以上）の機能で、外部の監視サービスは「Cloudflare で完結させる」方針から外れる。Upptime（GitHub Actions で動く監視）と同じ考え方で、すでにデプロイに使っている Actions に足した。落ちるたびに失敗メールが続かないよう、Issue を1つだけ立て、戻ったら自動で閉じる。
- **CSP はいきなり強制しない。** Void はページに直にスクリプトを書くので、`script-src` には `'unsafe-inline'` が要る。それでも、ほかのサイトのスクリプトの読み込みと、ほかのサイトへの送信は止められる。本番では Cloudflare がゾーンに入れる計測のスクリプトもあるので、まず「報告だけ」にして、Workers のログに `[csp]` で違反が出ないのを 1 週間ほど見てから強制に切り替える。GitHub なども使う段階的な入れ方。
- **security.txt の Expires は配るたびに 180 日先にした。** RFC 9116 で Expires は必須で、1 年以内が推奨。固定の日付だと書き換えを忘れたときに無効になる。
- **IndexNow は Crawler Hints ではなく自前で送る。** Cloudflare の Crawler Hints（無料）は CDN のキャッシュの状態から更新を推測する仕組みで、Worker が返すページには効きにくい。新しい画像はコードで分かるので、毎時の cron が「この 1 時間に作られた公開中の画像」をまとめて送る。審査で公開した投稿は、審査の API がその場で送る。Google は IndexNow を使っていないので、sitemap のまま。
- **D1 のバックアップは足さない。** D1 の Time Travel が 30 日分（このアカウントは Workers Paid。Free だと 7 日）を常に持っていて、追加費用も無い。戻し方を `docs/operations.md` に書いた。
- **HSTS preload は見送り。** 一度載せると外すのに数か月かかる。

## つまずき

- PageSpeed Insights の API をキー無しで呼ぶと `Quota exceeded for quota metric 'Queries' and limit 'Queries per day'` になった。キー無しの枠はほかの利用者と共有らしい。本番の速さは PR #41 で測っているので、今回はローカルの Lighthouse で a11y・SEO だけを見た。
- `vite preview` はリモートの binding（Images）のために Cloudflare のトークンを求めて起動しなかった。ローカルの確認は `npm run dev` で行った。

## ブログに使えそうな話

- 「無料の範囲で、落ちたら気づける」: GitHub Actions の定期実行で監視し、Issue を障害の記録にする。
- CSP を Report-Only から始める理由と、報告を Workers のログで見る方法。
- IndexNow を 30 行で入れる。

## 関連

- RFC 9116（security.txt）: https://www.rfc-editor.org/rfc/rfc9116
- Upptime: https://github.com/upptime/upptime
- D1 Time Travel: https://developers.cloudflare.com/d1/reference/time-travel/
- Crawler Hints: https://developers.cloudflare.com/cache/advanced-configuration/crawler-hints/
- IndexNow: https://www.indexnow.org

## 追記: hono 5 の版上げを止める（PR #58 を閉じる）

- Dependabot が hono を 4.13 から 5.0 に上げる PR #58 を出した。Void（1.14・最新の 1.15 とも）は hono `^4` に依存している。
- PR の版でビルドすると、Worker に hono が2つ入った（`node_modules/hono` の 5 と `node_modules/void/node_modules/hono` の 4）。アプリが投げる `HTTPException` と Void の中の `HTTPException` が別のクラスになる。ローカルでは 404・401 が正しく返ったが、得るものが無く、壊れる余地だけが増える。
- PR #58 は閉じ、`dependabot.yml` で hono のメジャーの版上げを止めた。Void が hono 5 に上がったら外す。
