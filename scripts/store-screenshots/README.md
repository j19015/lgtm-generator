# ストアのスクリーンショットを撮る

Chrome ウェブストアに載せる画像（1280×800 を 5 枚、440×280 のタイル、日英）を作ります。出来上がりは `docs/store/`、掲載の文面は `extension/STORE.md` です。

```sh
npm i --no-save playwright && npx playwright install chromium   # Playwright はリポジトリの依存に入れていない
node scripts/store-screenshots/shoot.cjs ja
node scripts/store-screenshots/shoot.cjs en
node scripts/store-screenshots/compose.cjs
```

- `shoot.cjs`: 拡張を読み込み、GitHub の画面を `github.html` に、lgtmkit.com の API と画像を `mock/` に差し替えて撮ります。外にはつなぎません。素材は `raw/`（git に入れない）。
- `compose.cjs`: 素材に見出しと説明を添えて仕上げます。文言はこのファイルの `SLIDES` にあります。日本語は Noto Sans JP で描くので、入れてから動かします。
- 拡張の画面が変わったら撮り直します。ストアの案内どおり、スクリーンショットは最新の版に合わせます。
- `mock/` の写真には CC BY が含まれます（`mock/CREDITS.md`）。写る画像を変えたら、`compose.cjs` のクレジットも直します。
