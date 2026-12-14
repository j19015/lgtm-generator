# lgtmkit

**PR に貼る LGTM 画像を、クリック1回で。** 選んで押すと Markdown がコピーされるので、レビューのコメントにそのまま貼れます。

[lgtmkit.com](https://lgtmkit.com) · [Chrome 拡張](https://lgtmkit.com/extension) · [MCP サーバー](https://lgtmkit.com/ai) · [API](https://lgtmkit.com/docs/api) · [English](README.md)

<table>
  <tr>
    <td><a href="https://lgtmkit.com/p/WdP6FNLNVJ"><img src="https://lgtmkit.com/i/WdP6FNLNVJ.webp" width="260" alt="LGTM"></a></td>
    <td><a href="https://lgtmkit.com/p/QUEUK7dr9J"><img src="https://lgtmkit.com/i/QUEUK7dr9J.webp" width="260" alt="SHIP IT"></a></td>
    <td><a href="https://lgtmkit.com/p/wBCEDdG4PP"><img src="https://lgtmkit.com/i/wBCEDdG4PP.webp" width="260" alt="APPROVED"></a></td>
  </tr>
</table>

<sub>写真（Wikimedia Commons）: <a href="https://commons.wikimedia.org/wiki/File:Koala_in_Zoo_Duisburg.jpg">Koala in Zoo Duisburg</a>（Till Niermann、<a href="https://creativecommons.org/licenses/by/3.0">CC BY 3.0</a>）、<a href="https://commons.wikimedia.org/wiki/File:Seehund_(Phoca_vitulina)_auf_Spiekeroog_03.jpg">Seehund (Phoca vitulina) auf Spiekeroog 03</a>（Stephan Sprinz、<a href="https://creativecommons.org/licenses/by/4.0">CC BY 4.0</a>）、<a href="https://commons.wikimedia.org/wiki/File:Rode_vos_-_red_fox_-_Vulpes_vulpes_7.jpg">Rode vos - red fox - Vulpes vulpes 7</a>（BouketenCate、<a href="https://creativecommons.org/licenses/by/4.0">CC BY 4.0</a>）。800×500 に切り抜き、明るさを下げて文字を加えました。</sub>

## できること

- **すぐ使える画像の一覧。** 写真は [Wikimedia Commons](https://commons.wikimedia.org/) の CC0・パブリックドメイン・CC BY の作品だけを使います。文字（`LGTM`・`LGTM!`・`LGTM!!`・`SHIP IT`・`APPROVED`）はサーバーで載せます。
- **押すだけでコピー。** `[![LGTM](画像)](詳細ページ)` がコピーされます。GitHub のコメントでは画像として表示され、画像の詳細ページ（写真のクレジットや投稿者）につながります。
- **自分でも作れます。** Commons の写真を探して文字を選ぶほか、GitHub でログインすれば自分の画像を投稿できます。投稿は自動チェックと運営者の確認を経て公開します。
- 見る、コピーする、拡張・MCP サーバー・API を使うだけなら、**ログインはいりません**。

## 使い方

### サイトで

[lgtmkit.com](https://lgtmkit.com) で画像を押し、レビューのコメントに貼ります。

### Chrome 拡張

<img src="docs/images/extension-button.jpg" width="640" alt="GitHub のコメント欄に出る LGTM ボタン">

GitHub のコメント欄にボタンが出ます。**LGTM** でおまかせの1枚、**▾** で選んだ1枚を貼れます。入力欄の右クリックや `Alt+Shift+L` からも使えます。

入れ方は [lgtmkit.com/extension](https://lgtmkit.com/extension) にあります。Chrome ウェブストアは審査中です。ソースは [`extension/`](extension/) です。

### MCP サーバー（AI のレビュー向け）

AI エージェントが PR を承認するときに、LGTM 画像を添えられます。読み取りだけのサーバーで、ログインもキーもいりません。

```sh
claude mcp add --transport http --scope user lgtm https://lgtmkit.com/mcp
```

ツールは `get_lgtm_image`（おまかせで1枚、言葉や文字で絞り込める）と `search_lgtm_images`（候補を最大10枚）です。ほかのクライアントでの入れ方は [lgtmkit.com/ai](https://lgtmkit.com/ai) にあります。

### API

読み取りの JSON API は、ほかのサイトからも呼べます（CORS）。

```sh
curl 'https://lgtmkit.com/api/images/random'
```

どの画像にも、そのまま貼れる `markdown` が付いています。詳しくは [lgtmkit.com/docs/api](https://lgtmkit.com/docs/api) にあります。

## 構成

すべて Cloudflare の上で動きます。

| 役割 | 使うもの |
| --- | --- |
| 画面と API | [Void](https://void.cloud)（Vite・Hono・React）を Cloudflare Workers に |
| データ | D1（画像・通報・ログイン） |
| 画像のファイル | R2（Worker から配信） |
| 文字を載せる | Cloudflare Images binding（`text()` / `draw()`） |
| 投稿のチェック | Workers AI |
| 写真の収集 | Cron Triggers（Wikimedia Commons から） |
| デプロイ | GitHub Actions |

## 開発

Node.js 24.22 以上が必要です。

```sh
npm install
npm run db:migrate   # ローカルの D1 にテーブルを作る
npm run dev          # http://localhost:5173
npm run typecheck
```

ローカルの Images シミュレーターは文字を描けないので、開発中に作った画像には文字が入りません。構成、API の一覧、デプロイ、投稿と審査の仕組みは [docs/development.md](docs/development.md) にあります。

コントリビュートの前に [CONTRIBUTING.md](CONTRIBUTING.md) を読んでください。脆弱性の報告は [SECURITY.md](SECURITY.md) の方法でお願いします。

作るまでの経緯（判断の理由やつまずき）は [docs/devlog/](docs/devlog/README.md) に残しています。

## ライセンス

- **コード:** [MIT](LICENSE)
- **写真:** Wikimedia Commons の各作品のライセンス（CC0・パブリックドメイン・CC BY）に従います。クレジットは各画像の詳細ページ（`/p/:id`）にあります。
- **投稿された画像:** 権利は投稿者に残ります。[利用規約](https://lgtmkit.com/terms)のとおり、LGTM 画像としてコードレビューなどで使えます。MIT の対象外です。
- **フォント:** [Anton](https://fonts.google.com/specimen/Anton)（SIL Open Font License 1.1、[`public/fonts/OFL-Anton.txt`](public/fonts/OFL-Anton.txt)）
