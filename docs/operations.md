# 運用のチェックリスト

lgtmkit.com を「落ちたら気づける・攻撃に強い・見つけてもらえる」状態に保つための一覧です。
項目を足したり状態が変わったりしたら、ここを直します。状態は「済」「一部」「未」「見送り」の4つです。

## 稼働と障害

| 項目 | 状態 | どこで |
| --- | --- | --- |
| 外からの稼働監視（15 分ごと） | 済 | `.github/workflows/uptime.yml`。トップ・一覧 API（D1）・画像（R2）・sitemap を見て、落ちたら Issue を1つ立て、戻ったら閉じる |
| デプロイ後のスモークテスト | 済 | `.github/workflows/deploy.yml` の Smoke test |
| エラーのログ | 済 | Workers Observability（`void.config.ts` の `observability`）。Cloudflare の Workers > lgtm-generator > Logs |
| D1 のバックアップ | 済 | D1 Time Travel（常に有効・無料。このアカウントは Workers Paid なので 30 日、Free だと 7 日）。戻し方は下の「D1 を戻す」 |
| R2 の画像のバックアップ | 見送り | 消すのは審査と投稿者の操作だけで、行は残る。必要になったら別バケットへの複製を考える |

公開リポジトリでは、60 日間コミットが無いと定期実行（Uptime・CodeQL）が止まります。Actions の画面から再開できます。

### D1 を戻す

```bash
npx wrangler d1 time-travel info lgtm-generator --timestamp=2026-12-14T12:00:00Z   # その時点の bookmark を見る
npx wrangler d1 time-travel restore lgtm-generator --timestamp=2026-12-14T12:00:00Z # 上書きで戻す（戻す前の bookmark が表示される）
```

戻すとその時点より後の書き込みは消えます。戻したあとに出た bookmark で、戻す前に戻せます。

## セキュリティ

| 項目 | 状態 | どこで |
| --- | --- | --- |
| HTTPS・HSTS、nosniff、iframe 禁止、Referrer-Policy、Permissions-Policy、COOP | 済 | `middleware/01.security.ts` |
| CSP（読み込み先を絞る） | 一部 | 今は Report-Only。違反は `/api/csp-report` から Workers のログに `[csp]` で残る。1 週間ほど違反が無ければ強制に切り替える |
| API の回数の制限 | 済 | `src/limits.ts`（Rate Limiting binding） |
| ほかのサイトからの書き込みを断る | 済 | `src/origin.ts`（`Origin` を確かめる。通報や作成を、ほかのサイトを開いた人のブラウザから送らせない） |
| 通報で一覧を空にされない | 済 | `routes/api/images/[id]/report.ts`（24 時間の通報が 20 件を超えたら自動では隠さない） |
| デプロイ用の Cloudflare トークンの期限と絞り込み | 未 | Cloudflare の画面（Koki さん）。期限を付け、要らない権限を外す |
| 本番デプロイを GitHub の Environment で守る | 未 | GitHub の Settings > Environments（Koki さん）。`production` を main だけにし、Cloudflare の secrets を移す |
| リリースのタグの保護・リリースの書き換え禁止 | 未 | GitHub の Settings > Rules と Releases（Koki さん）。`extension-v*` |
| 脆弱性の連絡先 | 済 | `SECURITY.md` と `/.well-known/security.txt`（RFC 9116。Expires は配るたびに 180 日先） |
| 依存の更新 | 済 | `.github/dependabot.yml`（毎週月曜、npm と Actions をそれぞれ1つの PR に） |
| コードの静的解析 | 済 | `.github/workflows/codeql.yml`（JS/TS と Actions、PR ごとと毎週） |
| Dependabot alerts・security updates、Secret scanning | 未 | リポジトリの Settings > Advanced Security（Koki さんの画面で有効にする） |
| WAF のページ用の回数制限 | 未 | Cloudflare の WAF の無料ルール1つ（Koki さんの画面） |
| HSTS preload | 見送り | 一度載せると外すのに数か月かかる。サブドメインを使う予定が固まってから |

## 検索と集客

| 項目 | 状態 | どこで |
| --- | --- | --- |
| canonical・noindex・sitemap・robots.txt | 済 | `middleware/03.seo.ts`、`routes/sitemap.xml.ts`、`routes/robots.txt.ts` |
| 構造化データ（WebSite・ImageObject） | 済 | `pages/index.server.ts`、`pages/p/[id].server.ts` |
| OGP 画像 | 済 | `public/og.png`（`scripts/og-image.py`） |
| Google Search Console | 済 | ドメインプロパティ。sitemap 送信済み |
| IndexNow（Bing・Yandex など） | 済 | `src/indexnow.ts`。毎時の cron がこの 1 時間の新しい画像を、審査の API が公開した画像を送る。鍵は `/indexnow-key.txt` |
| Bing Webmaster Tools | 未 | Search Console から取り込む（Koki さんのアカウント） |
| Lighthouse（a11y・ベストプラクティス・SEO） | 済 | 2026-12-15 に主なページで 100（ローカル。トップは空の DB で 404 が出て 96） |
| 表示の速さ | 済 | サムネイル（PR #30）、キャッシュ（PR #23）、D1 の往復を減らす（PR #41） |
| MCP Registry | 済 | `server.json` と `.github/workflows/mcp-registry.yml`（`io.github.j19015/lgtmkit`） |
| 外部の掲載先 | 済 | Chrome ウェブストアで公開（2026-12-15） |
