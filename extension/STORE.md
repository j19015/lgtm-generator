# Chrome ウェブストアの掲載の下書き

デベロッパー登録（初回のみ 5 米ドル）と提出は Koki さんの手元で行う。お金がかかるので、登録の前に Koki さんの OK を取る。

## 基本情報

- 名前: LGTM — レビューに貼る画像
- カテゴリ: デベロッパー ツール
- 言語: 日本語（既定）と英語。拡張の中の文言は `_locales/` にあり、0.4.0 から英語にも対応。ダッシュボードの「ストアの掲載情報」で英語を選び、下の「英語の掲載情報」を貼る
- ホームページ: https://lgtmkit.com/extension
- サポート: https://github.com/j19015/lgtmkit/issues
- プライバシー ポリシー: https://lgtmkit.com/extension#privacy

## 概要（132 文字まで）

GitHub のコメント欄のボタン、右クリック、ショートカットから、LGTM 画像の Markdown をすぐに貼れます。

## 説明

プルリクエストのレビューに貼る LGTM 画像を、GitHub を離れずに入れられる拡張です。

・コメント欄にカーソルを置くと、右下に「LGTM」のボタンが出ます。押すとおまかせの1枚を、▾ から選んだ1枚を貼ります。
・入力欄で右クリックして「LGTM」から貼れます。GitHub 以外の入力欄でも使えます。
・Alt+Shift+L でおまかせの1枚を貼ります。
・おまかせは「猫」「犬」などのタグで絞れます（設定か、おまかせのタブで選びます）。
・☆ を押した画像はお気に入りになり、右クリックのメニューにも並びます。

画像は Wikimedia Commons の CC0・CC BY・パブリックドメインの写真から作ったものと、確認を通った利用者の投稿です。貼られる Markdown は画像の詳細ページにリンクしていて、元の写真のクレジットを確かめられます。

ログインはいりません。アクセス解析や広告の仕組みは入れていません。

## 英語の掲載情報

ダッシュボードで言語に English を足して貼る。名前と概要は `_locales/en/messages.json` の `extName` と `extDescription` から自動で入る。

### Description

Paste an LGTM image into a pull request review without leaving GitHub.

- Put your cursor in a comment box and an "LGTM" button appears at the bottom right. Click it for a random image, or pick one from ▾.
- Right-click any text box and choose "LGTM". It works outside GitHub too.
- Alt+Shift+L pastes a random image.
- Narrow the random picks to a tag such as Cats or Dogs (in Settings or on the Random tab).
- Star an image to keep it in Favorites. Favorites also show up in the right-click menu.

The images are made from CC0, CC BY and public-domain photos on Wikimedia Commons, and from uploads that passed review. The pasted Markdown links to the image's page on lgtmkit.com, where you can see the photo credit.

No sign-in. No analytics or ads.

The menus follow your browser's language (English or Japanese).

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
- スクリーンショット 1280×800: GitHub のコメント欄のボタン、▾ で開いた画面、右クリックのメニュー、ポップアップ（公開前に本番で撮る）
- 小さいプロモーション タイル 440×280: 任意
