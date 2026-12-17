# Chrome ウェブストアの掲載の下書き

デベロッパー登録（初回のみ 5 米ドル）と提出は Koki さんの手元で行う。お金がかかるので、登録の前に Koki さんの OK を取る。

## 検索で見つかるように（2026-12-18 に見直し）

ストア内の検索は、名前と概要（manifest の `extName`・`extDescription`）が一番効き、次に評価と「入れた数と外した数」が効く（[公式: Discovery](https://developer.chrome.com/docs/webstore/discovery)）。説明文は検索の語よりも、入れるかどうかを決める材料として書く。同じ語を並べると Keyword Spam の規約で止められる（[公式: Creating a great listing page](https://developer.chrome.com/docs/webstore/best-listing)）。

- 名前にサイトの名前 `lgtmkit` と、探す人が打つ `LGTM`・`GitHub`・`code review`（日本語は「レビュー」「LGTM 画像」）を入れる。競合の LGTM 拡張は「LGTM」「GitHub LGTM」「Copy LGTM」のような名前が多く、`LGTM` だけでは埋もれる。
- 名前と概要は manifest の文言なので、変えるときは `version` を上げる（ストアの審査に出る）。
- `default_locale` は `en`（0.5.1 から）。日本語と英語以外のブラウザの人にも、ストアと拡張の中で英語が出る。
- 説明文・スクリーンショット・プロモーション タイルはダッシュボードで言語ごとに入れる。
- 順番に注意: `default_locale` が英語なので、英語の説明文とスクリーンショットをダッシュボードに入れて「下書きを保存」してから、版を上げた PR を main に入れる。Actions の提出（publish）は、保存した下書きの掲載情報もまとめて審査に出す。逆にすると、英語の掲載が空のまま審査に出る。

## 基本情報

- 名前（`_locales/*/messages.json` の `extName`）
  - 英語: lgtmkit — LGTM images for GitHub code review
  - 日本語: lgtmkit — GitHub のレビューに LGTM 画像を貼る
- カテゴリ: デベロッパー ツール
- 言語: 英語（既定）と日本語。ダッシュボードの「ストアの掲載情報」で言語を切り替えて、それぞれの説明文と画像を入れる
- ホームページ: https://lgtmkit.com/extension
- サポート: https://github.com/j19015/lgtmkit/issues
- プライバシー ポリシー: https://lgtmkit.com/extension#privacy

## 概要（132 文字まで。manifest の `extDescription`）

- 英語: Paste an LGTM image into a GitHub pull request review in one click, from the comment box button, right-click menu or Alt+Shift+L.
- 日本語: GitHub のプルリクエストのレビューに、LGTM 画像を1クリックで貼れます。コメント欄のボタン、右クリック、Alt+Shift+L から使えます。

## 説明（日本語）

```
GitHub のプルリクエストのレビューに、LGTM 画像を1クリックで貼れる拡張です。コメント欄の右下に出る「LGTM」ボタンを押すと、画像の Markdown がカーソルの位置に入ります。Approve するときのレビューの欄でも使えます。

できること
・コメント欄のボタン: 押すとおまかせの1枚を、▾ から選んだ1枚を貼ります
・選ぶ画面: おまかせ・新着・人気・お気に入り・最近使った画像から選べます
・右クリック: 入力欄で右クリックして「LGTM」から貼れます。GitHub 以外の入力欄でも使えます
・ショートカット: Alt+Shift+L でおまかせの1枚を貼り、Alt+Shift+K で選ぶ画面を開きます
・タグで絞る: おまかせを「猫」「犬」などのタグの画像だけにできます
・お気に入り: ☆ を押した画像は、右クリックのメニューにも並びます
・画面の色: GitHub の中では、GitHub のライト・ダークに合わせます

画像について
画像は lgtmkit.com のものです。Wikimedia Commons の CC0・CC BY・パブリックドメインの写真から作った画像と、確認を通った利用者の投稿です。貼られる Markdown は画像の詳細ページにリンクしていて、写真の作者とライセンスを確かめられます。

プライバシー
ログインはいりません。アクセス解析や広告の仕組みは入れていません。個人を特定する情報は送りません。画像を使ったときは、人気の順に数えるために画像の ID だけを送ります。すべてのサイトを読む権限は使いません。

無料です。コードは MIT ライセンスで公開しています。
https://github.com/j19015/lgtmkit

GitHub の公式の拡張ではありません。
```

## 説明（英語）

```
Paste an LGTM image into a GitHub pull request review in one click. An "LGTM" button appears at the bottom right of the comment box, and clicking it puts the image Markdown at your cursor. It also works in the review box when you approve.

What it does
- Comment box button: click for a random image, or pick one from ▾
- Picker: Random, New, Popular, Favorites and Recent
- Right-click: choose "LGTM" in any text box, on GitHub or elsewhere
- Shortcuts: Alt+Shift+L pastes a random image, Alt+Shift+K opens the picker
- Tags: narrow the random picks to a tag such as Cats or Dogs
- Favorites: star an image to keep it handy, also in the right-click menu
- Theme: on GitHub, follows GitHub's light or dark theme

About the images
The images come from lgtmkit.com. They are made from CC0, CC BY and public-domain photos on Wikimedia Commons, plus uploads that passed review. The pasted Markdown links to the image's page, where you can see the photographer and the license.

Privacy
No sign-in. No analytics or ads. No personal data is sent. When you use an image, only its ID is sent, to count popular images. It does not ask to read all websites.

The menus follow your browser's language (English or Japanese).

Free, and the code is open source under the MIT License.
https://github.com/j19015/lgtmkit

Not affiliated with or endorsed by GitHub.
```

## 単一用途の説明

コードレビューのコメントに LGTM 画像の Markdown を入れること。

## 権限の理由（審査の入力欄に書く）

| 権限 | 理由 |
| --- | --- |
| contextMenus | 右クリックに「LGTM」のメニューを出すため |
| storage | お気に入り・最近使った画像・設定を保存するため |
| activeTab | 右クリックかショートカットを押したときだけ、そのタブの入力欄に Markdown を入れるため |
| scripting | activeTab で許されたタブに、Markdown を入れる処理を一度だけ実行するため |
| ホスト権限（lgtmkit.com） | 画像の一覧を読み、使った回数を数えるため |
| content script（github.com） | コメント欄にボタンを出し、選んだ画像の Markdown を入れるため |

リモートのコードは実行しない（読み込むのは JSON と画像だけ）。

## データの扱い（審査のチェック項目）

- 集めるもの: なし（使った画像の ID をサーバーに送り、回数として数えるだけ。利用者を特定する情報は送らない）
- 売らない・第三者に渡さない・本来の用途以外に使わない

## 画像

- アイコン 128×128: `icons/128.png`
- スクリーンショット 1280×800（5 枚、言語ごと）と小さいプロモーション タイル 440×280: リポジトリの `docs/store/` の `ja-*.png`・`en-*.png`。ダッシュボードで言語を切り替えて、それぞれの 5 枚とタイルを入れる
- 作り方: `scripts/store-screenshots/`（README あり）。Playwright で拡張を読み込み、GitHub の画面を偽のページに、lgtmkit.com の API と画像を `context.route` で差し替えて撮る。写真は本番の画像（CC BY を含む）なので、写っている写真のクレジットを画像の下に入れている。撮り直すときも、CC BY の写真を使ったらクレジットを入れる
