# Chrome ウェブストアの掲載を、検索で見つかるように見直す

- 日付: 2026-12-18
- PR: （このログを含む PR）
- スレッド: 拡張をストア検索で見つかりやすくする

## ひとことで

ストアの拡張の名前を「LGTM — レビューに貼る画像」から「lgtmkit — GitHub のレビューに LGTM 画像を貼る」（英語は「lgtmkit — LGTM images for GitHub code review」）に変え、概要に GitHub・プルリクエスト・1クリックを入れました。スクリーンショットは日英それぞれ 5 枚と、プロモーション タイルを作り直しました。英語の掲載で、選ぶ画面のタブが閉じるボタンに重なっていたのも直しています。

## やったこと

- 03:00 ごろ　Koki さんが「ストア掲載を強くする」を選び、スレッドを始めた。
- 03:05　公開中の掲載を WebFetch で読んだ。版は 0.5.0、利用者 3 人、評価なし、スクリーンショット 3 枚（0.1 のころの画面で、文字なし）。英語のページでも説明文は日本語のままで、英語の説明は貼られていなかった。
- 03:10　公式の案内（Discovery、Creating a great listing page）と、競合の LGTM 拡張を読んだ（下の表）。
- 03:20〜　Playwright で拡張を読み込み、GitHub の画面と lgtmkit.com の API を差し替えて撮った。英語で開くと、選ぶ画面の「Recent」が閉じるボタン（×）に重なっていた。
- 撮った画面に見出しと説明を添えて、1280×800 を 5 枚、440×280 のタイルを 1 枚、日英で作った（`docs/store/`）。撮り方は `scripts/store-screenshots/` に残した。
- 拡張の名前と概要（`_locales/*/messages.json`）を変え、`default_locale` を `en` にし、版を 0.5.1 にした。

## 判断と理由

- 名前を変えた。ストアの検索は名前と概要が一番効く（公式の Discovery では「掲載ページのメタデータ」と評価・利用の数で並べると書かれている）。いまの名前にはサイト名の lgtmkit も GitHub も無く、「lgtmkit」で探した人に出ない。ほかの LGTM 拡張は「LGTM」「GitHub LGTM」「Copy LGTM」のように短く、`LGTM` だけでは並ぶだけになる。
- 語を詰め込まない。説明文に同じ語を並べるのは Keyword Spam の規約違反で、止められることがある。名前は「何をする拡張か」が読める文にした。
- `default_locale` を英語にした。日本語と英語以外のブラウザ（ドイツ語など）では、ストアの名前・概要と拡張の中身が日本語で出ていた。英語の説明をダッシュボードに入れるのと同じ審査で出す。
- スクリーンショットに見出しを付けた。何もない画面だけより、何ができるかが一目で分かる。色はサイトと同じ紙・インク・承認の緑で、グラデーションと大きな影は使わない。
- 写真のクレジットを画像の下に入れた。写っているのは本番の画像で、CC BY の写真（Mike Baird、Crusier、Christopher Michel、Christian Ferrer）を含む。プロジェクトの決まりどおり、使った場所に作者とライセンスを出す。

調べた競合（2026-12-18 時点のストアの表示）:

| 名前 | 利用者 | 評価 | 説明の要点 |
| --- | --- | --- | --- |
| Copy LGTM | 195 | 5.0（4 件） | PR 画面にボタン、20 枚からランダム、Approve の自動選択 |
| LGTM Bar - Quick LGTM Image Picker | 10 | なし | 概要に「GitHub pull request reviews」と非公式の断り |
| lgtm-chrome-extension | 5 | なし | ランダム 1 枚を HTML でコピー |
| GitHub LGTM | 5 | なし | Approve 時に定型文を入れる（画像ではない） |
| lgtmkit（この拡張、変更前） | 3 | なし | 名前に lgtmkit も GitHub も無い |

## つまずき

- GitHub のページに埋め込んだ選ぶ画面（iframe）が、headless のスクリーンショットではぼやけて写った（`deviceScaleFactor: 2` でも 1 倍で描いたように見える）。同じ大きさで `picker.html?embed=1` を別のページで開いて撮り、合成で重ねた。
- 撮影中に設定でおまかせを「猫」にすると、そのあと開く画面にも「Cats」と出て、猫でない写真と並んでしまった。設定の撮影を最後にした。
- コンテナに日本語のフォントが無く、文泉驛（中国語の字形）で描かれた。npm の `@fontsource/noto-sans-jp` の woff2 を fontTools で ttf にして `~/.fonts` に入れた。
- 写真の ID は API の決まり（`l`・`I`・`O`・`0`・`1` を使わない 10 文字）に合わないと、拡張が画像を捨てる。最初に `OtterAbcd2` と付けて一覧が出なかった。

## ブログに使えそうな話

- 「ストアの検索は名前で決まる」: 名前に何を入れたか、競合の名前の並び。
- 撮影用の偽の GitHub と偽の API。`context.route` で外につながずに、本番と同じ見た目を撮る。
- 変更前後のスクリーンショット: 前は `/mnt/project-files/lgtm-extension/store/`、後は `docs/store/`。

![英語の 1 枚目](../../store/en-1.png)

## 関連

- 公式: [Discovery on the Chrome Web Store](https://developer.chrome.com/docs/webstore/discovery)、[Creating a great listing page](https://developer.chrome.com/docs/webstore/best-listing)
- 掲載の文面: `extension/STORE.md`
- 撮り方: `scripts/store-screenshots/README.md`
