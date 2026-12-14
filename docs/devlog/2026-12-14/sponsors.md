# GitHub Sponsors で支援を受け付ける準備

- 日付: 2026-12-14
- PR: #PRNUM
- スレッド: GitHub Sponsors で支援を受け付ける

## ひとことで

収益化の第一歩として、GitHub Sponsors への支援リンクを置ける仕組みを入れました。リンクは `void.config.ts` の `SPONSORS_URL` に URL を入れたときだけ、フッターと「使い方」に出ます。リポジトリには `.github/FUNDING.yml` を足し、Sponsors が有効になると「Sponsor」ボタンが出るようにしました。

![使い方ページの「支援について」とフッター（SPONSORS_URL を入れたときの表示）](images/sponsors-about.png)

## やったこと

- 17:31 収益化の調査で推奨 1 番目だった GitHub Sponsors を進めることになる。
- 17:33 `https://github.com/sponsors/j19015` を開くと、プロフィールに転送された。Sponsors のアカウントはまだ無い。
- 17:40 リンクを出すかどうかを `SPONSORS_URL` で切り替える形にした。shared（`middleware/01.viewer.ts`）に入れて、レイアウトと「使い方」で読む。
- 17:50 `npm run typecheck` が通ることと、ローカルで URL を入れたときの表示（デスクトップとスマホ）を確かめた。

## 判断と理由

- **URL を設定で切り替える。** Sponsors の審査が終わる前にリンクを出すと、押した人がプロフィールに飛ばされて意味が分からない。空のあいだは何も出さず、審査が通ったら 1 行変えて出す。
- **置き場所はフッターと「使い方」だけ。** ギャラリーやコピーの流れに割り込むと、使いやすさを損ねる。ヘッダーにも置かない。
- **拡張には置かない。** 拡張は GitHub の画面の中で動くので、支援の案内を出すとレビューの邪魔になる。
- **CSS は足さない。** フッターのリンクは既存の並びに 1 つ足すだけにした。`pages/style.css` の末尾は並行スレッドとぶつかりやすい。
- 「広告はありません」とは書かなかった。将来、広告を検討する余地を残すため。

## つまずき

- クラウドの環境からは `github.com/sponsors/...` が 403（このセッションの GitHub への接続の制限）になり、WebFetch も上限で読めなかった。Koki さんの PC の Claude のブラウザで開き、プロフィールに転送されることを確かめた（GitHub 自身のページなので危険はない）。

## ブログに使えそうな話

- 「無いものは出さない」: 設定が空ならリンクを出さない作りは、Search Console のタグや Web Analytics と同じ考え方。
- 支援リンクを目立たせすぎない置き方。

## 関連

- [GitHub Sponsors のドキュメント](https://docs.github.com/sponsors)
- [FUNDING.yml の書き方](https://docs.github.com/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/displaying-a-sponsor-button-in-your-repository)
