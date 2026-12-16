# フッターをリンクの3列と大きなロゴに作り直す

- 日付: 2026-12-17
- PR: #（作成後に記入）
- スレッド: 参考サイトで LGTMKit の UI を磨く

## ひとことで

フッターのリンクを「画像・ツール・lgtmkit」の3列に分け、下に「LGTM」のロゴを幅いっぱいに置きました。これまで1行に並べていたリンクが探しやすくなり、ページの終わりもはっきりしました。

## やったこと

- 01:23 Koki さんが X の投稿「AI っぽく見えないデザインにする参考サイト 9 選」を共有。
- 01:26 9 サイトの見方を Koki さんが選択（PC の Claude 用ブラウザで見る。クラウド環境からはどのサイトも通信が許可されていなかった）。
- 01:27 footer.design、60fps.design、saaspo.com、land-book.com、bencho.dev を見て、本番の lgtmkit.com と比べた。
- 01:30 ヘッダーや一覧はすでに整っていて、フッターだけが「説明文＋リンク 8 個（支援するを除く）の 1 行」で弱いと判断。フッターを作り直した。
- 01:35 ライト・ダーク、1280px・700px・390px・320px、英語版、404 で表示を確かめた。

![作り直す前のフッター](images/footer-before-desktop.png)
![作り直した後のフッター](images/footer-after-desktop.png)
![スマートフォンでのフッター](images/footer-after-mobile.png)

## 判断と理由

- 参考にした型: footer.design の「Grid」「Large Type」。Baseten や Trove のように、リンクを分類した列で並べ、サービスの名前を大きく置くもの。60fps.design 自身のフッターも、分類した列で並べている。
- 列の分け方: 「画像（ギャラリー・週間ランキング・写真から作る・投稿する）」「ツール（Chrome 拡張・GitHub Action・API・MCP）」「lgtmkit（使い方・利用規約・GitHub・支援する・言語）」。これまでフッターに無かった「ギャラリー」「写真から作る」「投稿する」「GitHub Action」を足した。
- 大きなロゴの色: 紙より一段沈んだ色（`--paper-sunk`）。紙とインクの 2 色の決まりの中で、文字やリンクより目立たないようにした。読み上げには出さない（`aria-hidden`）。
- 大きさ: コンテナクエリの単位（`cqi`）で、フッターの幅いっぱいになる大きさにした。字の下 1 割ほどを切って、ページの終わりの印にした。
- 選ばなかったもの: saaspo.com や land-book.com の LP の型（大きな見出しとボタン）。lgtmkit はギャラリーを先に見せる構成を選んでいる（2026-12-14 の UI 監査）ので変えない。affectui.com・bencho.dev・horizonx.so・boardui.com・inspora.design は React の部品集や UI キットで、lgtmkit は自前の CSS なので取り入れていない。
- 飾りのロゴは、Windows のハイコントラストと印刷では出さない（文字の色で塗られて大きな塊になるため。subagent レビューの指摘）。
- CSS は `components/footer.css` に分けた。`pages/style.css` の末尾は並行の作業でぶつかりやすいため。

## つまずき

- クラウド環境からは 9 サイトにも lgtmkit.com にも通信できなかった（プロキシの 403）。Koki さんの選択で、PC の Claude 用ブラウザで見た（Koki さんの Chrome は使っていない）。

## ブログに使えそうな話

- 「AI っぽさ」はフッターに出やすい。リンクを 1 行に並べただけのフッターは、どのサイトでも同じに見える。
- 参考サイトを見て、変えるところを 1 か所に絞った話（9 サイトのうち、使ったのは footer.design の型だけ）。

## 関連

- 共有された投稿: https://x.com/maxinspo/status/2132874482955985248
- https://www.footer.design/styles/large-type
- https://60fps.design/
