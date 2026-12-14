# lgtm

PR のレビューに貼る LGTM 画像を、クリック1回で Markdown としてコピーできる Web アプリです。
写真は [Wikimedia Commons](https://commons.wikimedia.org/) の CC0・CC BY・パブリックドメインの作品を使い、Cloudflare の Images binding で「LGTM」の文字を焼き込みます。

本番: https://lgtm-generator.koki-weben-main.workers.dev

## 構成

すべて Cloudflare の上で動きます。

| 役割 | 使うもの |
| --- | --- |
| アプリ（画面と API） | [Void](https://void.cloud)（Vite + Hono + React）を Workers にデプロイ |
| 画像のメタデータ・通報 | D1 `lgtm-generator` |
| 画像の本体（WebP） | R2 `lgtm-generator-images`（公開せず `/i/:id.webp` から配る） |
| 文字の焼き込み | Images binding の `text()` / `draw()` |
| 自動収集 | Cron Trigger（`crons/collect.ts`。300 枚までは毎時 6 枚、その後は毎日 04:00 JST に 8 枚） |
| デプロイ | GitHub Actions（`.github/workflows/deploy.yml`） |

```
pages/      画面（ギャラリー / つくる / 詳細 / 使い方）。*.server.ts がデータを読む
routes/     API と画像の配信
src/        生成処理・Commons との通信など、画面と API で共有するもの
crons/      定期実行
db/         Drizzle のスキーマとマイグレーション
public/     フォント（Anton、OFL）など
```

## API

Chrome 拡張（計画のステップ3）からも使う前提の JSON API です。

| メソッドとパス | 内容 |
| --- | --- |
| `GET /api/images?sort=new\|popular&page=1` | 一覧（24件ずつ） |
| `GET /api/images/random` | ランダムに1枚 |
| `GET /api/images/:id` | 1枚 |
| `POST /api/images` | `{ photoId, caption }` から LGTM を作る（1時間20枚まで） |
| `POST /api/images/:id/copy` | コピー回数を数える |
| `POST /api/images/:id/report` | 通報（別々の人から3件で非公開） |
| `GET /api/photos/search?q=cat` | 使える写真を探す |
| `GET /i/:id.webp` | 画像 |

各画像には `markdown`（`[![LGTM](画像)](詳細ページ)`）が付いています。

## 開発

Node.js 24.22 以上が必要です（`.nvmrc`）。

```sh
npm install
npm run db:migrate   # ローカルの D1 にテーブルを作る
npm run dev          # http://localhost:5173
npm run typecheck
```

- ローカルの Images シミュレーターは `text()` / `draw()` を持たないため、開発中は文字なしの画像で保存されます。文字の仕上がりは本番で確かめます。
- スキーマを変えたら `npx void db generate` でマイグレーションを作り、コミットします。本番には `void deploy` が当てます。

## デプロイ

main に入ると GitHub Actions が `void deploy` を実行します。リポジトリの secrets に次の2つが必要です。

- `CLOUDFLARE_API_TOKEN`: Workers Scripts Edit（初回は Workers Admin 相当）、D1 Edit、Workers R2 Storage Edit を持つトークン
- `CLOUDFLARE_ACCOUNT_ID`

秘密の値は Worker の Secret に入れます（`npx void secret put HASH_SALT`）。

## ライセンス表示

- 写真のクレジットは各画像の詳細ページ（`/p/:id`）に出します。
- 文字のフォントは [Anton](https://fonts.google.com/specimen/Anton)（SIL Open Font License 1.1、`public/fonts/OFL-Anton.txt`）です。
