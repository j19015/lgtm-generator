<p align="center">
  <a href="https://lgtmkit.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/images/banner-dark.png">
      <img alt="lgtmkit: PR に貼る LGTM 画像" src="docs/images/banner-light.png" width="100%">
    </picture>
  </a>
</p>

<p align="center">
  <b>承認に、写真を一枚。</b> コードレビュー用の LGTM 画像を、クリック1回で Markdown としてコピーできます。無料です。
</p>

<p align="center">
  <a href="https://lgtmkit.com"><b>lgtmkit.com</b></a> ·
  <a href="https://lgtmkit.com/extension">Chrome 拡張</a> ·
  <a href="https://lgtmkit.com/docs/mcp">MCP サーバー</a> ·
  <a href="https://lgtmkit.com/docs/api">API</a> ·
  <a href="README.md">English</a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-17794a"></a>
  <a href="https://github.com/j19015/lgtmkit/releases"><img alt="Chrome 拡張の版" src="https://img.shields.io/github/manifest-json/v/j19015/lgtmkit?filename=extension%2Fmanifest.json&label=extension&color=17794a"></a>
  <a href="https://github.com/j19015/lgtmkit/actions/workflows/deploy.yml"><img alt="デプロイの状態" src="https://img.shields.io/github/actions/workflow/status/j19015/lgtmkit/deploy.yml?branch=main&label=deploy"></a>
</p>

<p align="center">
  <img src="docs/images/extension-button.jpg" alt="GitHub のコメント欄の LGTM ボタンで Markdown が入る" width="100%"><br>
  <sub>GitHub のコメント欄で <b>LGTM</b> を押すと…</sub>
</p>

<p align="center">
  <img src="docs/images/extension-preview.jpg" alt="コメントのプレビューに、LGTM の文字が入ったコアラの写真が出る" width="720"><br>
  <sub>…承認のコメントに画像が付きます。</sub>
</p>

## 特長

- **登録もキーもいりません。** サイトを開いて、画像を押して、貼るだけです。
- **レビューの場所で使えます。** GitHub のコメント欄のボタン、右クリック、`Alt+Shift+L` から貼れます。
- **AI のレビューにも。** MCP サーバーを足すと、Claude Code や Codex などが承認するときに画像を添えます。
- **職場でも安心して貼れます。** 写真は [Wikimedia Commons](https://commons.wikimedia.org/) の CC0・パブリックドメイン・CC BY の作品だけで、どの画像もクレジットのページにつながります。文字は決まった中から選ぶ形で、投稿は確認してから公開します。
- **無料のオープンソースです。** MIT ライセンスで、Cloudflare の上だけで動いています。

## はじめかた

### 1. サイトで

**[lgtmkit.com](https://lgtmkit.com)** で画像を押し、レビューのコメントに貼ります。コピーされるのはこの形です。

```md
[![LGTM](https://lgtmkit.com/i/WdP6FNLNVJ.webp)](https://lgtmkit.com/p/WdP6FNLNVJ)
```

迷ったら、ページ上部の「おまかせでコピー」で1枚選べます。先に「猫」などのタグを選ぶと、そのタグの中から選びます。よく使う画像は ☆ でお気に入りに入れると、次からページ上部に並びます（登録なしで、このブラウザに保存します）。

[週間ランキング](https://lgtmkit.com/ranking) では、週ごと（日本時間の月曜〜日曜）によくコピーされた画像を見られます。

### 2. Chrome 拡張

**[Chrome ウェブストア](https://chromewebstore.google.com/detail/dpdgjmleoojebcenannplkihhcekijbc)** から入れられます（説明は [lgtmkit.com/extension](https://lgtmkit.com/extension)）。GitHub ではこう使います。

| 操作 | できること |
| --- | --- |
| コメント欄の **LGTM** を押す | おまかせの1枚をカーソルの位置に貼る |
| となりの **▾** を押す | お気に入りや最近の画像から選んで貼る |
| 入力欄を右クリック →「LGTM」 | 同じことを GitHub 以外のサイトでも |
| `Alt+Shift+L` | マウスを使わずにおまかせの1枚 |

おまかせを猫だけ（犬・鳥なども）にしたいときは、拡張の設定か「おまかせ」のタブでタグを選びます。

自動で動くのは GitHub（と lgtmkit.com）だけです。ほかのサイトでは、右クリックかショートカットを押したときだけ動きます。

### 3. AI のレビュー向けの MCP サーバー

```sh
# Claude Code
claude mcp add --transport http --scope user lgtm https://lgtmkit.com/mcp

# Codex CLI
codex mcp add lgtm --url https://lgtmkit.com/mcp
```

あとは「この PR をレビューして、良ければ LGTM 画像つきで承認して」と頼むだけです。Streamable HTTP に対応したクライアントなら使えます。ほかのクライアントでの入れ方や、`CLAUDE.md`・`AGENTS.md` に書く1行は [lgtmkit.com/docs/mcp](https://lgtmkit.com/docs/mcp) にあります。

### 4. チーム全員の Approve に貼る GitHub Action

`.github/workflows/lgtm.yml` を置くと、そのリポジトリの Approve に LGTM 画像が1枚付きます。

```yaml
name: LGTM image
on:
  pull_request_review:
    types: [submitted]
permissions:
  pull-requests: write
jobs:
  lgtm:
    if: github.event.review.state == 'approved'
    runs-on: ubuntu-latest
    timeout-minutes: 2
    concurrency:
      group: lgtmkit-${{ github.event.pull_request.number }}
    steps:
      - uses: j19015/lgtmkit-action@v1
```

権限は `pull-requests: write` だけで、リポジトリの情報は外へ送りません。既定では Wikimedia Commons の写真だけを使い、失敗しても CI を止めません。同じリポジトリのブランチから PR を出すチーム向けです（フォークからの PR では、GitHub の仕様でコメントできません）。[GitHub Marketplace](https://github.com/marketplace/actions/lgtmkit-lgtm-image-on-approve) にも載っています。設定と、社内で入れるときの確認事項は [lgtmkit.com/docs/github-action](https://lgtmkit.com/docs/github-action) にあります（英語は [action/README.md](action/README.md)）。

### 5. API とコマンドライン

```sh
# おまかせの1枚をクリップボードへ（macOS。ほかは xclip や clip）
curl -s https://lgtmkit.com/api/images/random | jq -r .image.markdown | pbcopy

# 猫だけからおまかせ（タグは cat・dog・bird・sky など）
curl -s 'https://lgtmkit.com/api/images/random?tag=cat' | jq -r .image.markdown

# 言葉と文字で探す
curl -s 'https://lgtmkit.com/api/images?q=otter&caption=ship-it'

# タグで探す（cat・dog・cute・bird など）
curl -s 'https://lgtmkit.com/api/images?tag=cat&sort=popular'
```

読み取りの JSON API はキーなしで使え、ほかのサイトからも呼べます（CORS）。詳しくは [lgtmkit.com/docs/api](https://lgtmkit.com/docs/api) に、AI エージェント向けの目次は [/llms.txt](https://lgtmkit.com/llms.txt) にあります。API・MCP・GitHub Action の説明には英語版（[lgtmkit.com/en/docs](https://lgtmkit.com/en/docs)）もあります。

## 自分の画像を足す

うちの猫にも PR を承認させたい、という方は、[lgtmkit.com](https://lgtmkit.com) に GitHub でログインして画像を投稿し、文字を選んでください。投稿は自動チェックと確認を経てからギャラリーに並びます。

手元に写真がなくても、サイトで Wikimedia Commons の自由に使える写真を探して LGTM 画像を作れます。こちらはログインもいりません。

<table>
  <tr>
    <td><a href="https://lgtmkit.com/p/WdP6FNLNVJ"><img src="https://lgtmkit.com/i/WdP6FNLNVJ.webp" width="260" alt="LGTM"></a></td>
    <td><a href="https://lgtmkit.com/p/QUEUK7dr9J"><img src="https://lgtmkit.com/i/QUEUK7dr9J.webp" width="260" alt="SHIP IT"></a></td>
    <td><a href="https://lgtmkit.com/p/wBCEDdG4PP"><img src="https://lgtmkit.com/i/wBCEDdG4PP.webp" width="260" alt="APPROVED"></a></td>
  </tr>
</table>

<sub>写真（Wikimedia Commons）: <a href="https://commons.wikimedia.org/wiki/File:Koala_in_Zoo_Duisburg.jpg">Koala in Zoo Duisburg</a>（Till Niermann、<a href="https://creativecommons.org/licenses/by/3.0">CC BY 3.0</a>）、<a href="https://commons.wikimedia.org/wiki/File:Seehund_(Phoca_vitulina)_auf_Spiekeroog_03.jpg">Seehund (Phoca vitulina) auf Spiekeroog 03</a>（Stephan Sprinz、<a href="https://creativecommons.org/licenses/by/4.0">CC BY 4.0</a>）、<a href="https://commons.wikimedia.org/wiki/File:Rode_vos_-_red_fox_-_Vulpes_vulpes_7.jpg">Rode vos - red fox - Vulpes vulpes 7</a>（BouketenCate、<a href="https://creativecommons.org/licenses/by/4.0">CC BY 4.0</a>）。800×500 に切り抜き、明るさを下げて文字を加えました。コアラは先頭のスクリーンショットにも写っています。</sub>

## よくある質問

<details>
<summary><b>無料ですか。仕事やプライベートリポジトリでも使えますか。</b></summary>

使えます。画像を使うのに、アカウントも有料プランもいりません。回数の制限はありますが、ふだんのレビューで困らない量です。プライベートリポジトリにも貼れます。画像は lgtmkit.com から配信され、GitHub では GitHub の画像プロキシを通して読み込まれます。
</details>

<details>
<summary><b>写真の作者のクレジットは必要ですか。</b></summary>

コピーされる Markdown は画像の詳細ページにリンクしていて、そこに作品名・作者・ライセンス・加えた変更が出ています。リンクを消さずに貼れば大丈夫です。
</details>

<details>
<summary><b>何を記録していますか。</b></summary>

ギャラリー・拡張・MCP サーバー・API を使うだけなら、何も登録しません。閲覧数は Cookie を使わない Cloudflare Web Analytics で数えます。IP アドレスは保存せず、回数の制限と報告の重複の確認にはソルト付きのハッシュを使います。投稿のために GitHub でログインすると、GitHub の表示名・アイコン・メールアドレスを保存します。詳しくは[利用規約](https://lgtmkit.com/terms)にあります。
</details>

<details>
<summary><b>問題のある画像を見つけました。</b></summary>

画像の詳細ページの「問題を報告」か、support@lgtmkit.com からお知らせください。報告が集まると、確認するまで非公開になります。自分の作品が無断で使われている場合も同じです。
</details>

## 構成

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/architecture-dark.png">
  <img src="docs/images/architecture.png" alt="構成図: レビュアーと Chrome 拡張は Edge Cache を通って Workers 上の Void に届き、AI エージェントは /mcp で Void に直接届く。Void は Images・D1・R2・Workers AI を使い、写真は Wikimedia Commons から取り、ログインは GitHub OAuth。GitHub Actions がデプロイと拡張の ZIP を作る" width="100%">
</picture>

すべて Cloudflare の上で動いています。[Void](https://void.cloud)（Vite・Hono・React）を Workers に置き、データは D1、画像のファイルは R2、文字は Images binding で描き、投稿のチェックは Workers AI、写真の収集は Cron Triggers です。デプロイは GitHub Actions です。

```sh
npm install
npm run db:migrate   # ローカルの D1 にテーブルを作る
npm run dev          # http://localhost:5173
```

Node.js 24.22 以上が必要です。ローカルの Images シミュレーターは文字を描けないので、開発中に作った画像には文字が入りません。構成、API の一覧、デプロイ、投稿と審査の仕組みは [docs/development.md](docs/development.md) に、作るまでの経緯（判断の理由やつまずき）は [docs/devlog/](docs/devlog/README.md) にあります。

## コントリビュート

不具合の報告、アイデア、プルリクエストを歓迎します。先に [CONTRIBUTING.md](CONTRIBUTING.md) を読んでください。脆弱性は [SECURITY.md](SECURITY.md) の方法で、非公開でお知らせください。

レビューが少し楽しくなったら、**スター**を付けてもらえると、ほかの開発者にも見つけてもらいやすくなります。

## ライセンス

- **コード:** [MIT](LICENSE)
- **写真:** Wikimedia Commons の各作品のライセンス（CC0・パブリックドメイン・CC BY）に従います。クレジットは各画像の詳細ページ（`/p/:id`）にあります。
- **投稿された画像:** 権利は投稿者に残ります。[利用規約](https://lgtmkit.com/terms)のとおり、LGTM 画像としてコードレビューなどで使えます。MIT の対象外です。
- **フォント:** [Anton](https://fonts.google.com/specimen/Anton)（SIL Open Font License 1.1、[`public/fonts/OFL-Anton.txt`](public/fonts/OFL-Anton.txt)）
