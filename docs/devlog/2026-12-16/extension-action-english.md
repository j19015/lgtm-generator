# Chrome 拡張と GitHub Action のコメントを英語にも対応する

- 日付: 2026-12-16
- PR: （このログを含む PR）
- スレッド: 残りのページを英語にする

## ひとことで

Chrome 拡張のメニュー・画像を選ぶ画面・設定を、ブラウザの言語に合わせて英語でも出すようにしました（0.4.0）。GitHub Action が付けるコメントの下の1行は、英語の説明ページ（`/en/docs/github-action`）にリンクするようにしました（action-v1.1.0）。

## やったこと

- 午後 サイトの英語対応（[english-pages.md](english-pages.md)）で後回しにした2つを、Koki さんの「やっていいよ」で進めました。拡張は 0.3.1 がストアで公開済み（審査待ちの版が無い）と確かめてから版を上げました。
- 拡張: Chrome の決まった作り（`_locales/<言語>/messages.json` と `chrome.i18n.getMessage`）に沿って、文言を `ja` と `en` に分けました。
  - `manifest.json` の名前・説明・ショートカットの説明は `__MSG_extName__` などで引きます
  - 選ぶ画面と設定の HTML は `data-i18n` 属性に鍵を書き、`lib/i18n.js` の `localize()` で入れ替えます。HTML には日本語をそのまま残しています
  - サイトへのリンク（インストール後の案内、「サイトで探す」）は、英語のときは `/en` のページへ
  - 右クリックのメニュー、コメント欄のボタンの title と aria-label、「コピーしました」などの一時表示も同じ鍵から引きます
- Action: 新しい入力 `language`（既定 `en`、`ja` で日本語）を足し、コメントの下の1行を出し分けます。User-Agent の連絡先も英語の説明ページにしました。`action/test.sh` に英語と日本語の1行のテストを足しました。
- 16:40〜16:50 Playwright で拡張を `--load-extension` して確かめました（下の「つまずき」）。英語・日本語・ドイツ語の3つで、名前、選ぶ画面、設定、GitHub のコメント欄のボタンのラベルを読みました。
- ストアの英語の掲載文を `extension/STORE.md` に下書きしました。ダッシュボードで英語を足すのは Koki さんの手元で行います。

## 判断と理由

- 言語はブラウザの UI の言語に任せました。拡張の中に言語の設定は置いていません。Chrome の拡張は `_locales` で出し分けるのが決まった作りで、ストアの掲載情報も同じ言語の単位で分かれるためです（参考: Chrome for Developers「chrome.i18n」「Internationalize your extension」）。
- `default_locale` は `ja` のままにしました。英語にすると、ストアの既定の言語と今の掲載文が変わってしまうためです。そのため、日本語でも英語でもないブラウザ（ドイツ語など）では日本語で出ます。英語を既定にしたほうが親切なので、ストアの英語の掲載文がそろったら変える候補です。
- Action のコメントの1行は既定を英語にしました。Action は公開のリポジトリで世界中の人が読むコメントを付けるためです。日本語のチームは `language: ja` で今までどおりの1行にできます。サイトのページの言語は URL で分けているので（[english-docs.md](english-docs.md)）、リンク先も `/en/docs/github-action` にしました。

## つまずき

- Playwright で `--lang=ja` と `locale: "ja"` を付けても、拡張の `chrome.i18n.getUILanguage()` は `en-US` のままでした。ヘッドレスの Chromium は UI の言語を環境変数から決めるので、`env` に `LANGUAGE=ja` と `LANG=ja_JP.UTF-8` を渡すと日本語になりました。
- 選ぶ画面の下の「入力欄で Alt+Shift+L を押すと…」で、キーが消えていました。置き換えの目印に `\u0000` を差し込んでいたところ、`chrome.i18n.getMessage` が NUL の文字を落としていました。普通の文字の目印（`@KEY@`）に変えて直しました。
- コメント欄のボタンは closed の Shadow DOM の中にあり、ページの JavaScript からは読めません。CDP の `DOM.getDocument`（`pierce: true`）で中の title と aria-label を読みました。

## ブログに使えそうな話

- Chrome 拡張の多言語化は `_locales` と `__MSG_*__` だけで済み、ビルドが要らない
- ヘッドレス Chromium で拡張の言語を切り替えるには、起動の引数ではなく環境変数を使う

## 関連

- Chrome for Developers: chrome.i18n（https://developer.chrome.com/docs/extensions/reference/api/i18n）
- Chrome for Developers: Internationalize your extension（https://developer.chrome.com/docs/extensions/develop/ui/i18n）
- Chrome Web Store: Localize your listing（https://developer.chrome.com/docs/webstore/i18n）
