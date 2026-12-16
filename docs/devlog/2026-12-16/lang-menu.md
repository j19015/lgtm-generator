# 言語の切り替えを、地球儀のアイコンと一覧の形に作り直す

- 日付: 2026-12-16
- PR: （このログを含む PR）
- スレッド: 残りのページを英語にする

## ひとことで

ヘッダーの「English」の文字だけのリンク（[lang-switch.md](lang-switch.md)）を、地球儀のアイコン＋いまの言語名＋▾ のボタンに作り直しました。押すと「日本語 ✓ / English」の一覧が開きます。

![パソコンで一覧を開いたところ](images/lang-menu-desktop.png)

![スマホでは地球儀だけ](images/lang-menu-mobile.png)

## やったこと

- 11:04 Koki さんから、スクリーンショット付きで「こんなんじゃわからんでしょ、他のサイトとかアプリを学習してこい」と指摘がありました。「English」がナビの項目の1つに見え、言語の切り替えだと分からないためです。
- 11:05〜11:10 実在のサイトとライブラリの作りを調べました。
  - Docusaurus: ナビに翻訳のアイコン＋いまの言語名＋▾。押すと言語の一覧（`LocaleDropdownNavbarItem`）
  - VitePress: ナビに言語のフライアウト。対応するページへ移る（`VPNavTranslations`）
  - Starlight（Astro の説明サイト用）: 翻訳のアイコン付きの選択（`LanguageSelect`）
  - Smashing Magazine「Designing A Perfect Language Selector UX」: 地球儀などのアイコンを添える、いまの言語をその言語の名前で出す、国旗を使わない
- 11:10〜11:30 `components/LangMenu.tsx` を作りました。
  - ボタン: 地球儀（Lucide の globe）＋いまの言語名＋▾。画面の色の切り替えと同じ丸い枠に入れ、ナビの項目と見分けが付くようにしました
  - 一覧: いまの言語に ✓ と太字、もう一方はリンク。外を押す・Esc・Tab で外へ出ると閉じます
  - 行き先は前と同じ `switchTarget()`（同じページの反対の言語、無ければトップ）
- 11:30 Playwright で、開く・閉じる・移る、幅 320〜1280 でヘッダーが1行のままなことを確かめました。
- 11:35 subagent のレビューで、Safari ではキーボードで開いてからマウスでリンクを押すと、押す前に一覧が閉じてしまうと指摘されました（Safari はリンクを押してもフォーカスを移さない）。一覧の中を押しているあいだは閉じないようにしました。指で押す範囲の広げ方とハイコントラストの表示も、ほかのボタンにそろえました。

## 判断と理由

- **いまの言語を出す。** 前は「行き先の言語」を出していましたが、Docusaurus などはいまの言語を出し、一覧で選ばせます。「日本語 ▾」なら、押すと言語を変えられると分かります。
- **スマホでは地球儀だけにする。** 幅 400px 以下では言語名を入れるとヘッダーが2行になるため、アイコンだけにしました（VitePress もスマホではアイコン）。読み上げでは「言語: 日本語 (JA)」と読みます。幅 360px 未満は収まらないので外し、フッターの切り替えを使ってもらいます。
- **一覧はふつうのリンクのまま。** `<html lang>` を変えるため、ページごと読み直します。ARIA の menu の役割にはせず、開閉のボタンとリンクの一覧にしました（ナビでの言語の選択はリンクの集まりなので）。

## つまずき

- 1回目は「行き先の言語の名前を、目立たない文字で置く」作りにしました。目立たせないことを優先しすぎて、切り替えだと分からなくなりました。

## ブログに使えそうな話

- 「控えめ」と「分かる」の釣り合い。言語の切り替えは、アイコンと形で「切り替えだ」と伝える

## 関連

- Docusaurus `LocaleDropdownNavbarItem` https://github.com/facebook/docusaurus/blob/main/packages/docusaurus-theme-classic/src/theme/NavbarItem/LocaleDropdownNavbarItem/index.tsx
- VitePress `VPNavTranslations` https://github.com/vuejs/vitepress/blob/main/src/client/theme-default/components/VPNavTranslations.vue
- Starlight `LanguageSelect` https://github.com/withastro/starlight/blob/main/packages/starlight/src/components/LanguageSelect.astro
- Smashing Magazine「Designing A Perfect Language Selector UX」 https://www.smashingmagazine.com/2022/05/designing-better-language-selector/
