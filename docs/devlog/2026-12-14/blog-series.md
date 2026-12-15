# 開発ログを、ブログの連載と Qiita の記事にする

- 日付: 2026-12-14
- PR: （この PR）
- スレッド: 開発ブログ連載と Qiita 記事を書く

## ひとことで

この日の開発ログ（書いた時点で 20 本）を素材に、kt-tech.blog の連載「LGTMKit 開発記」全 8 回と、Qiita の記事 1 本の下書きを書きました。Qiita の記事は KDDIアジャイル開発センターの Advent Calendar 2026 に載せる予定です。下書きは公開していません。

## やったこと

| 時刻（JST） | できごと |
| --- | --- |
| 18:40 | Koki さん「開発ブログをシリーズで連載し、わかりやすくまとめたものを Qiita に。Qiita はどこかの Advent Calendar に載せたい」 |
| 18:42 | kt-tech.blog の形式を確かめる。記事は Notion のデータベースに書き、`Status` が `Published` で公開。連載は `Series` と `SeriesOrder` で組む |
| 18:43 | Qiita の Advent Calendar 2026 の空き枠を、クラウド側の環境で調べる |
| 18:44 | 連載の回数（5・8・12 回）とカレンダーの候補をカードで出す |
| 18:47 | Koki さんが「その他」を選び、「KDDIアジャイル開発センターでもいいかも」。シリーズ 3 に空きがあり、ブログ記事でも参加できると確かめる |
| 18:48 | Koki さん「おk」。8 回の連載に決まる |
| 18:50〜19:05 | 8 回と Qiita の記事を書く |
| 19:05 | 別の Claude（subagent）に、開発ログとコードで事実を確かめさせる。重要 5 件、中程度 15 件の指摘を直す |
| 19:07 | Koki さんが、MVP を選んだ理由（まず自分で使って価値を確かめる）と、猫の写真の入った画像を載せてよいことを回答 |
| 19:11 | Koki さんの Mac の Claude Code（Remote Control）が、LGTMKit の MCP で猫の LGTM 画像を取り、この PR に承認のコメントを書く。そのコメントを第 5 回と Qiita 記事の画像にする |
| 19:12 | Advent Calendar は 12/22 で仮置き。登録はまだしない（Koki さん） |

## 判断と理由

- **連載は 8 回**: 参考にした個人開発の記事（Zenn の Cloudflare の個人開発、DevelopersIO の Claude Code での開発の振り返り）は、1 本で 1 つのテーマを深く書いていた。書いた時点のログ 20 本を、テーマで 8 つにまとめた。
- **Qiita は技術に詳しくない人向け**: 冒頭で PR と LGTM を説明し、`ORDER BY RANDOM()` や索引の話は「全部の行を読んでいたのを、近くの行だけにした」と言い換えた。細かい話は連載で書き、リンクを置く。
- **カレンダーは KDDIアジャイル開発センター（Koki さんが決めた）**: 候補に出したのは Claude Code、Cloudflare Workers、CodeRabbit（賞品つき）、個人開発・OSS。
- **推測を書かない**: 下書きは Koki さんの一人称で書くので、気持ちや理由を推測で足すと、本人が言っていないことを本人の言葉として書くことになる。記録に無いところは空けて、本人に聞いた。

## つまずき

- kt-tech.blog と qiita.com は、クラウドの環境から直接は開けない。kt-tech.blog の形式は GitHub の raw ファイル（`claude.md`）で読んだ。Qiita は、環境の外からページを取ってくる WebFetch で読んだ。WebFetch の結果は古い写しのことがあり、カレンダーの空きは登録の画面で確かめ直す必要がある。
- subagent のレビューで、「MCP サーバーのプロトコルの部分は 200 行ほどで書けた」（実際の `src/mcp.ts` は 377 行）、「18 時半に PR が 26 本」（26 本目のマージは 18:38）、まだ出していない拡張の機能を出したように書いた箇所などが見つかった。開発ログに書いた「見込み」を、そのまま結果として書かないようにする。
- Remote Control を頼んだとき、カードの対象のフォルダ（デスクトップ）と、Koki さんが起動したフォルダ（ホーム）が違っていて、始まらなかった。カードを出し直して始まった。
- 撮った画像は Mac のデスクトップに保存されたが、クラウドの環境からは取り出せなかった（ファイルを取り込む道具が許可されていない）。Koki さんにチャットへ貼ってもらう。

![Claude Code が MCP で取った LGTM 画像を添えて書いた承認コメント（写真: 「Felis catus 02」Crusier、CC BY 3.0。LGTMKit で切り抜き、文字を加えた）](images/blog-series-ai-approve-comment.png)

## ブログに使えそうな話

- 開発ログを AI に書かせておくと、連載の素材がそのまま残る。
- AI が書いた下書きを、別の AI に一次資料と突き合わせさせる。

## 関連

- [KDDIアジャイル開発センター Advent Calendar 2026](https://qiita.com/advent-calendar/2026/kag)
- [Cloudflareの技術スタックを学ぶべく個人開発をしてみた（Zenn）](https://zenn.dev/shogomuranushi/articles/1c37a1ed4833ae)
- [Claude Codeを活用して作詞支援ツールを開発・リリースしたので技術構成を振り返ってみた（DevelopersIO）](https://dev.classmethod.jp/articles/sakushi-tech/)
- [kt-tech.blog の claude.md（Notion のプロパティ）](https://github.com/j19015/kt-tech.blog/blob/main/claude.md)
