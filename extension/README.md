# Chrome 拡張

GitHub のコメント欄・右クリック・ショートカットから LGTM 画像の Markdown を貼る拡張です。Manifest V3 で、ビルドはありません（このフォルダをそのまま読み込めます）。

使う人向けの説明と入れ方はサイトの `/extension` にあります。

## 使い道

| 入口 | 動き | 主なファイル |
| --- | --- | --- |
| GitHub のコメント欄のボタン | カーソルがある入力欄の右下に出る。左でおまかせの1枚、▾ で選んだ1枚を貼る | `content/github.js` |
| 右クリック →「LGTM」 | 入力欄なら貼る、それ以外ならコピー。お気に入りと最近使ったものも並ぶ | `background.js` |
| `Alt+Shift+L` | おまかせの1枚を、カーソルのある入力欄に貼る（無ければコピー） | `background.js` |
| ツールバーのアイコン（`Alt+Shift+K`） | 画像を選んでコピー。☆ でお気に入り | `picker/` |

おまかせ（ボタン・`Alt+Shift+L`・右クリック・選択画面の「おまかせ」タブ）は、設定の `randomTag`（`lib/tags.js`、サイトの `src/tags.ts` と同じ語）で絞れる。設定画面と「おまかせ」タブのどちらで替えても同じ値になり、`/api/images/random?tag=` と `/api/images?tag=` に渡す。

ポップアップと、GitHub の ▾ で開く画面は同じ `picker/picker.html` です（`?embed=1` のときは選んだものを親の GitHub の画面に送って貼る）。

## 決めていること

- 文言は `_locales/ja` と `_locales/en` の `messages.json`。ブラウザの言語で選ばれ、どちらでもない言語では既定（`default_locale`）の英語になる（0.5.1 から。ストアでも日本と英語圏以外の人に英語の掲載が出る）。文言を足すときは両方に同じ鍵を足し、JS では `lib/i18n.js` の `t()`、HTML では `data-i18n` 属性で引く。
- 接続先は `lib/config.js` の `ORIGIN`。変えるときは `manifest.json` の `host_permissions`・`content_scripts`・`homepage_url` も合わせる（CI の `extension.yml` が確かめる）。
- 権限は最小にする。GitHub 以外のページには、右クリックかショートカットを押したときだけ `activeTab` で入る。`<all_urls>` は使わない。
- GitHub の画面の作りは頻繁に変わるので、ボタンを特定の要素に差し込まず、入力欄の位置に重ねて浮かべる。
- 文字は `document.execCommand("insertText")` で入れる。React の入力欄にも伝わり、Ctrl+Z で戻せる。
- お気に入り（`storage.sync`）と最近使ったもの（`storage.local`）は ID・文字・短い名前だけを持つ。Markdown は `lib/api.js` の `urlsOf` で組み立てる。
- 開くたびに待たせないよう、一覧は前回の結果を `storage.local` に置いて先に出し、裏で取り直す（`lib/cache.js`）。おまかせは次の並びと次の 1 枚を先に取っておく。一覧の画像はサムネイル（`/i/:id.thumb.webp`）を使う。
- 見た目はサイトと同じ紙とインクの2色に、承認の緑を差す。フォントの Anton（OFL）は `fonts/` に同梱。

## 開発

1. `chrome://extensions` でデベロッパー モードをオンにし、「パッケージ化されていない拡張機能を読み込む」でこのフォルダを選ぶ。
2. ローカルのサーバー（`npm run dev`）につなぐときは、`lib/config.js` と `manifest.json` の本番の URL を `http://localhost:5173` に置き換える（コミットしない）。
3. 直したら `chrome://extensions` で再読み込みする。content script を変えたときは GitHub のタブも再読み込みする。

## 公開

- `manifest.json` の `version` を上げて main に入れると、GitHub Actions（`.github/workflows/extension.yml`）が `extension-v<version>` のリリースを作り、`lgtm-extension.zip` を付ける。サイトの ZIP のリンク（ストアを使えない人向け）はいつも最新のリリースを指す。
- Chrome ウェブストア: https://chromewebstore.google.com/detail/dpdgjmleoojebcenannplkihhcekijbc （2026-12-15 公開）。version を上げて main に入れると、Actions が同じ ZIP をストアにも提出する（設定は `PUBLISHING.md`）。掲載文は `STORE.md`。審査中に次の版を出すと、前の提出は取り下げられる。
