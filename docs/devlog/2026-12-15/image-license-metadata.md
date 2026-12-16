# 画像の構造化データにライセンスの3項目を出す

- 日付: 2026-12-15
- PR: #68, #69
- スレッド: lgtmkit.com 画像の構造化データの修正

## ひとことで

詳細ページの ImageObject が、どの画像でも license・acquireLicensePage・copyrightNotice の3つを出すようになりました。Search Console の「画像メタデータ」の通知（重大ではない問題3件）に対応します。

## やったこと

- 17:07 Koki さんが Search Console の通知を見て「直して」と依頼しました。
- 詳細ページの `pages/p/[id].server.ts` を読み、3項目が欠ける画像を3種類見つけました（Issue #67）。
  - 投稿画像は、3項目とも出していませんでした。
  - Commons のパブリックドメインの写真は、Commons がライセンスの URL を返さないので license がありませんでした。
  - Commons の作者が分からない写真は、copyrightNotice がありませんでした。
- 次のように直しました。
  - パブリックドメインの写真の license は、Public Domain Mark 1.0 の URL を指します。
  - 作者が分からない写真の copyrightNotice は、ライセンス名と「Wikimedia Commons」だけを書きます。
  - 投稿画像の license は利用規約の「画像を使う」（`/terms#use`）を指し、acquireLicensePage は利用規約のページにしました。
  - 投稿画像の copyrightNotice は「© 投稿者の表示名」です。
- 利用規約の見出し「画像を使う」に `id="use"` を付けました。文面は変えていないので、TERMS_VERSION は上げていません。

- 本番の API を見ると、CC0 の写真でも licenseUrl が null でした。Commons の LicenseUrl は http で、画面に出す値を作る `src/present.ts` が https 以外を捨てるためです。#69 で、URL がないときはライセンス名（CC0 1.0、CC BY x.x、Public domain）から決まった URL を使うようにしました。

## 判断と理由

- 投稿画像の権利は、利用規約で投稿者に残ると決めています。そのため copyrightNotice には投稿者の表示名を書きます。
- 表示名がない投稿は copyrightNotice を出しません。事実でない権利者を書くより、推奨項目が1つ欠けるほうを選びました。
- 作者が分からない写真に、作者名を作って書くことはしません。

## つまずき

この環境からは lgtmkit.com に直接つながらず、本番のどの画像で項目が欠けているかは数えられませんでした。コードから欠ける条件を洗い出して、すべての条件を直しました。
