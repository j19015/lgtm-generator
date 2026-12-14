# 検索と SNS の土台、独自ドメイン lgtmkit.com、収益化の調べもの

- 日付: 2026-12-14
- PR: #10
- スレッド: 集客と収益化の土台を整える

## ひとことで

OGP・sitemap・構造化データ・計測をそろえ、独自ドメイン lgtmkit.com に移しました。収益化は似たサービスと広告網の条件を調べ、「まず集客と計測、PV が増えたら開発者向け広告を1枠」という順番を提案しました。

## やったこと（JST）

| 時刻 | できごと |
| --- | --- |
| 15:08 | Koki さん「Search Console なども含め、将来的に収益化できたら嬉しい」 |
| 15:16 | SEO の土台を PR #10（下書き）に。収益化の調査結果を返す |
| 15:28 | Koki さん「独自ドメインをとればいい。安くて制限にかかりづらいもの」。Registrar API で空きを調べ4候補を出す |
| 15:31 | Koki さんが lgtmkit.com を選んで購入 |
| 15:35 | Custom Domain と旧 URL の転送を PR #10 に追加 |
| 15:40 | Koki さん「全部やってくれ」。Claude がトークン権限・OAuth App・Search Console のボタンを押す。Search Console は Cloudflare の Domain Connect で DNS 確認が一度で通った |

## きっかけ

Koki さん「アプリとしてできることは色々やろう。Search Console なども含め、将来的に収益化できたら嬉しい」。

## やったこと

- **OGP**: サイト全体の既定（`og:site_name`・`og:locale`・1200×630 の `/og.png`・`twitter:card`）を `void.config.ts` の `head` に置いた。画像の詳細ページは、LGTM 画像そのもの（800×500 の WebP）をプレビューに使う。
- **canonical**: `middleware/02.seo.ts` で全ページに付ける。`?sort=popular` やシャッフルの `?seed=` はクエリを外した URL を正にする。URL の元は `SITE_URL`。独自ドメインに移るときはここを変えるだけで canonical・sitemap・構造化データがそろって変わる。
- **sitemap.xml / robots.txt**: `routes/sitemap.xml.ts` と `routes/robots.txt.ts`。Void の routes はファイル名の途中のドットをそのままパスにしてくれる。サイトマップには画像サイトマップ（`image:image`）も入れた。`/api/`・`/admin`・`/me` は巡回させない。
- **構造化データ**: ホームに `WebSite` と `WebApplication`。詳細ページに `ImageObject`（作者・ライセンス・`acquireLicensePage`）と `BreadcrumbList`。Google 画像検索でライセンス情報が出るのを狙う。ライセンスは Commons から取り直して DB に入れた値だけを使う。
- **計測**: Cloudflare Web Analytics。workers.dev はゾーンが無く自動で入らないので、JS ビーコンを埋める。Cookie を使わず IP も保存しないので、この app の方針（IP を保存しない）と合う。利用規約の「記録するもの」に一文足した。
- **所有権確認**: workers.dev は DNS を触れないので、Search Console は「URL プレフィックス」＋ HTML タグで確認する。トークンは公開される値なので `void.config.ts` の `vars` に置き、空のあいだはタグを出さない。Bing 用の枠も用意した。
- OGP 画像と apple-touch-icon は、紙とインクの配色で HTML を組み、Playwright で PNG にした。

## 判断の経緯

- Void には `OgImageResponse`（画像ごとの OGP をその場で描く）もあるが、詳細ページには既に LGTM 画像があり、それが一番伝わるので使わなかった。
- Void の `void project analytics` は Cloudflare に直接デプロイした場合はゾーンのデータを読む仕組みで、workers.dev だけでは使えない。独自ドメインを付けたら使える。

## 収益化の調べもの（2026-12-14 時点）

- 似た LGTM サービス（LGTMeow、LGTMoon、Chrome 拡張の Copy LGTM など）に、広告や有料機能で稼いでいるものは見つからなかった。趣味・OSS として運営されている。
- **AdSense** は `vercel.app` などの共有サブドメインでは審査が通らず、独自ドメインで通ったという報告が多い（Google は明文化していない）。workers.dev も同じ扱いになると見ている。
- **開発者向け広告**: Carbon Ads は月 1 万 PV 以上・他の広告と併用不可、CPM の目安 $1.50〜2.30。EthicalAds は月 5 万 PV 以上、目安 $2.50（欧米の閲覧が中心の場合）。日本からの閲覧は単価が下がる。
- **GitHub Sponsors** は個人アカウントなら手数料なしで、今すぐ始められる。
- **拡張の有料機能**は ExtensionPay（Stripe）などで作れるが、LGTM 拡張の利用者は数百人規模で、課金の母数にならない。

## 独自ドメイン lgtmkit.com

- Koki さんの条件は「安くて、制限にかかりづらい」。Cloudflare Registrar の API（`registrar/domain-check`）で空きと原価を一度に調べた。lgtm.com・lgtm.dev・lgtm.app・lgtmgen.com は取得済み。安いがスパム扱いされやすい .xyz や .top は外し、.com と .dev に絞って4つ出した。
- Koki さんが lgtmkit.com（$11.17/年、更新も同額）を選び、購入した。
- `void.config.ts` の `routes` に Custom Domain として書き、`SITE_URL` を切り替えた。canonical・sitemap・構造化データ・拡張のつなぎ先が一緒に変わる。
- 旧 URL（workers.dev）で開かれたページは 301 で移す（`middleware/00.canonical-host.ts`）。ただし画像（`/i/`）と API は移さない。すでに PR に貼られた Markdown や古い拡張を壊さないため。
- デプロイ用トークンにゾーンの「Workers Routes 編集」が要る。GitHub ログインの OAuth App のコールバック URL も新しいドメインに変える。

## つまずき

- 本番の workers.dev はこのコンテナのネットワークから開けない（許可されたホストではない）。本番での確認は Koki さんのブラウザか、デプロイ後の Search Console の URL 検査で行う。
