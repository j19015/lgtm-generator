# Slack などに貼ったときの OGP 画像を見やすくする

- 日付: 2026-12-14
- PR: #（作成後に記入）
- スレッド: リンクの OGP 画像を見やすくする

## ひとことで

lgtmkit.com を Slack に貼ると、右の画像の「LGTM」が左右で切れ、下の説明文も小さすぎて読めませんでした。OGP 画像を、中央に「LGTM」と承認のチェック、その下に `lgtmkit.com` だけを置くデザインに作り直し、正方形に切られても横長のままでも同じように読めるようにしました。

![作り直す前と後。左が横長のまま、右が Slack と同じ中央の正方形の切り抜き](images/og-image-crops.png)

## やったこと

- 21:46 Koki さんが Slack に lgtmkit.com を貼ったスクリーンショットを共有。タイトルと説明文は分かりやすいが、右の画像は「GTM」とチェックの一部、途中で切れた説明文しか見えていなかった。
- 21:52 Koki さんが作り直しを了承。
- スクリーンショットで切り抜きの範囲を確かめた。1200×630 の画像のうち、中央の 630×630（x = 285〜915）が正方形のサムネイルになっていた。左上の `images for code review` の末尾と、中央の説明文のまん中だけが写っていたことから分かる。
- 既存の `public/og.png` は手で作ったもので、作る手順が残っていなかった。`scripts/og-image.py` を足し、同じ色とフォント（Anton と JetBrains Mono）で作るようにした。
- 中身（LGTM・チェック・URL）は横 486px・縦 247px で、中央の正方形の中に左右 70px ほどの余白を残して入る。X の 2:1（上下を 15px ずつ切る）でも欠けない。
- Slack や X は画像を URL ごとに覚えているので、`og:image` を `/og.png?v=2` にして取り直させる。

## 判断と理由

- **中央に寄せ、端には何も置かない**: Slack はリンクの画像を右側に小さな正方形で出し、X の大きいカードは 2:1、Facebook や LinkedIn は 1.91:1 で出す。どこでも残るのは中央の正方形だけなので、そこに必要なものを全部入れた。プラットフォームごとの安全な範囲は公表されておらず、「1200×630 は出発点で、Slack の見え方は保証されない」とする解説もある（関連を参照）。
- **小さい文字を入れない**: Slack のサムネイルは 1 辺がおよそ 80〜180px に縮む。元の画像の 22px の説明文は 3〜6px になって読めない。説明はタイトルと description が担うので、画像は「何のサイトか一目で分かる印」に絞った。
- **枠線をやめた**: 元の画像は外側に細い枠があったが、正方形に切ると上下の線だけが残って、途中で切れたように見えていた。
- **URL は残した**: 34px の `lgtmkit.com` は、180px の正方形でも 10px ほどで読める。リンクの先がどこかを画像でも示せる。
- **詳細ページはそのまま**: `/p/:id` は LGTM 画像そのもの（800×500）を OGP に使っていて、もともと中央に LGTM の文字があるので変えていない。

## つまずき

- OGP 画像の作り方が残っておらず、同じ見た目で直すには一から作り直すしかなかった。今回スクリプトにしたので、次からは `python3 scripts/og-image.py` で作れる。

## ブログに使えそうな話

- 「OGP は 1200×630」だけでは足りない。Slack は正方形に切るので、大事なものは中央の 630×630 に入れる。
- 切り抜きの範囲は、実際に貼ったスクリーンショットに写っている部分から逆算できる。
- 前後を比べた図: `images/og-image-crops.png`

## 関連

- [OG Image Best Practices in 2026: What Gets Clicked on X, LinkedIn, and Slack](https://screenhance.com/blog/og-image-best-practices)
- [Open Graph Image Sizes and Dimensions: The Complete 2026 Guide](https://dev.to/grabbit/open-graph-image-sizes-and-dimensions-the-complete-2026-guide-1k16)
- [Unfurling links in messages（Slack）](https://docs.slack.dev/messaging/unfurling-links-in-messages/)
