# Chrome 拡張を作る（ステップ3）

## ひとことで

GitHub のコメント欄のボタン、右クリック、ショートカットの3つから LGTM 画像を貼れる Chrome 拡張を作った。入れ方を迷わないよう、サイトに `/extension` のページを足し、ZIP を GitHub Releases から配る仕組みも用意した。

## やったこと（時系列、時刻は JST）

- 15:10 Koki さんから「拡張の入れ方も含めて開発者体験が良くなるように。右クリックで使えるとか」。前の調査（`shuffle-and-research.md`）の「ボタン1つでランダム挿入」と「ポップアップで選ぶ」の2本立てを土台にした。
- 15:11 置き場所を決める。モノレポの `extension/` に、ビルドなしの素の JavaScript で置いた（判断と理由を参照）。
- 15:12〜15:15 service worker（右クリック・ショートカット）、画像を選ぶ画面、GitHub のボタン、設定画面を書いた。
- 15:15 サイトに `/extension` を足した。入っているかどうかを拡張が `<html data-lgtm-extension>` で知らせ、ページの表示が「入っています」に変わる。
- 15:16 `extension.yml` を足した。`version` を上げて main に入れると、`extension-v<version>` のリリースに `lgtm-extension.zip` が付く。
- 15:17〜15:19 Playwright で Chromium に拡張を読み込んで確かめた。本番には届かないので、ローカルの D1 に試しの画像を 28 枚入れ、GitHub の画面は `context.route` で偽のページに差し替えた。
- 15:19 メニューの項目が増えてスマホ幅でナビが縦に折れていたので、2段目に回して横にスクロールさせた。

## 判断と理由

- **モノレポに置き、ビルドしない。** API の形（`present()`）と拡張が同じ PR で変わるので、同じリポジトリが追いやすい。拡張は数百行なので、バンドラーを入れずに ES Modules のまま読み込む。ストアに上げる ZIP もフォルダをそのまま固めるだけになる。
- **権限を最小にする。** GitHub 以外のページには、右クリックかショートカットを押したときだけ `activeTab` で入る。`<all_urls>` を求めると、入れるときに「すべてのサイトのデータの読み取りと変更」と出て、開発者ほど入れるのをためらう。
- **ボタンを GitHub の要素に差し込まない。** GitHub の画面は React で作られていて、ツールバーの作りがよく変わる。カーソルのある入力欄の位置を毎フレーム読み、右下に重ねて浮かべた。ボタンは closed の Shadow DOM に入れ、GitHub の CSS と混ざらないようにした。
- **文字は `execCommand("insertText")` で入れる。** `value` を書き換えると React が変更に気づかず、送信時に消える。`insertText` なら入力として伝わり、Ctrl+Z で戻せる（テストで確認）。前に文字があるときは空行をはさむ。
- **選ぶ画面はポップアップと共通。** GitHub の ▾ では `picker.html?embed=1` を iframe で開く。拡張のページなので GitHub の CSP に画像の読み込みを止められず、選んだ結果は `postMessage` で親に返す（送り元が自分の iframe かを確かめる）。
- **お気に入りはログインなしで。** 調査で挙げた「お気に入り・最近使った」をブラウザに保存した。お気に入りは `storage.sync` で同じ Google アカウントの Chrome に同期する。容量が小さいので ID・文字・短い名前だけを持ち、Markdown はその場で組み立てる。
- **右クリックの文言を場所で変える。** 入力欄では「おまかせで貼る」、それ以外では「おまかせでコピー」。お気に入りと最近使ったものはサブメニューに6件ずつ並べ、名前は Commons の作品名から作る。
- **入れ方は ZIP とストアの2段構え。** ストアの登録は初回に 5 米ドルかかるので、Koki さんの OK を待つ。それまでは GitHub Releases の ZIP を「パッケージ化されていない拡張機能」として読み込んでもらう。入れた直後に `/extension?installed=1` を開き、3つの使い方を見せる。
- **権限とデータの扱いをページに書く。** 開発者は権限を見て入れるかを決める。ストアの審査でもプライバシー ポリシーの URL が要るので、`/extension#privacy` をそのまま使う。

## つまずき

- `activeTab` は右クリックかショートカットを押したときにだけ許される。Playwright から service worker の関数を直接呼ぶと「Cannot access contents of the page」になる。テスト用のコピーだけ `host_permissions` に github.com を足して確かめた。
- このコンテナからは本番（workers.dev）に届かない。ローカルの dev サーバーに試しの画像を入れて使った。
- ポップアップの閉じるボタンが `hidden` でも出ていた。`display: grid` が `hidden` に勝っていたので、`[hidden] { display: none !important; }` を足した。

## ブログに使えそうな話

- 「権限を増やさずに、どのサイトの入力欄にも貼る」には `activeTab` ＋ `scripting.executeScript` が使える。右クリックとショートカットの操作がそのまま許可になる。
- GitHub のような React の入力欄に拡張から文字を入れるなら `execCommand("insertText")`。非推奨の API だが、Chrome では今も入力イベントと Undo の履歴が正しく残る。
- サイトと拡張の連携は、content script が `<html>` に data 属性を付けるだけで足りる。「入っています」の表示や、ストアと ZIP の出し分けに使える。

![GitHub のコメント欄に出るボタン](images/chrome-extension-github-button.png)
![▾ で開く選ぶ画面](images/chrome-extension-github-picker.png)
![ツールバーのポップアップ](images/chrome-extension-popup-copied.png)
![入れた直後に開くページ](images/chrome-extension-welcome.png)

## 関連（PR・コミット）

- PR #12 Chrome 拡張と導入ページを追加する: https://github.com/j19015/lgtm-generator/pull/12
