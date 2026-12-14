# Chrome 拡張をストアに出す準備と、アイコンの作り直し

- 日付: 2026-12-14
- PR: #14・#16・#17、このログの PR
- スレッド: Chrome 拡張を作り開発者体験を高める

## ひとことで

拡張を Chrome ウェブストアに出すための材料（文言、スクリーンショット、ZIP）をそろえ、アイコンを「肉球の承認スタンプ」に作り直しました。初回の提出はダッシュボードでしかできないので Koki さんが行い、2 回目からは version を上げて main に入れるだけで、GitHub Actions がストアへ提出します。

## やったこと

1. 独自ドメイン lgtmkit.com に移ったあとも、配布中の ZIP（0.1.0）が古い workers.dev を向いていたので、version を 0.1.1 に上げて出し直した（PR #14）。
2. Koki さんがデベロッパー登録料 5 米ドルを支払った。
3. 提出に貼る文言とスクリーンショット（1280×800）を作り、Koki さんの Mac のデスクトップに `lgtm-store` フォルダとして置いた。
4. Koki さんの「アイコンがすごく適当」を受けて作り直した（PR #16・#17）。
5. 16:58 に Koki さんがダッシュボードで初回の提出を済ませた。掲載文、権限の理由、プライバシーの欄は、スレッドに出したコードブロックをコピーして貼った。サポートの連絡先は support@lgtmkit.com（Cloudflare Email Routing で転送）。
6. Koki さんの「提出もしてほしい」を受けて、ストアへの自動提出を workflow に足した（このログの PR）。

## 判断と理由

### 初回の提出は Koki さんが行う

Claude in Chrome は Chrome ウェブストアのページを操作できません（`The extensions gallery cannot be scripted.`）。Mac の画面操作（computer use）でも、ブラウザは「見るだけ」の扱いでクリックできません。さらに Chrome Web Store API は新しいアイテムを作れず、ストアの説明やプライバシーの欄もダッシュボードでしか埋められません。そこで初回は、文言をコピーして貼るだけの手順書を用意し、Koki さんが提出します。

### 2 回目からは Actions が提出する（鍵を持たない）

API の v2（v1.1 は 2026 年 10 月で終了）は、アップロードと公開をサービス アカウントで行えます。サービス アカウントの鍵（JSON）を secrets に置く方法もありますが、漏れると誰でも拡張を差し替えられます。そこで Workload Identity 連携を選びました。Actions は実行のたびに GitHub の OIDC トークンを Google Cloud に見せて、1 時間だけ使えるトークンをもらいます。`j19015/lgtm-generator` の main 以外からはもらえない条件を付けています。

OAuth のリフレッシュトークンを使う方法も選びませんでした。同意画面が「テスト中」のままだと、トークンが 7 日で切れるためです。

GitHub に置くのは ID 4 つだけで、どれも秘密の値ではないので Variables にしました。値が空のあいだは提出を飛ばすので、設定が済む前に version を上げても workflow は失敗しません。

### アイコンは肉球の承認スタンプ

最初の版は文字だけの緑の四角で、Koki さんに「すごく適当」と言われました。デスクトップの猫の写真から作る案も出しましたが、写真は 16px で何か分からず、「もっと可愛い写真あった」とも言われました。そこで「LGTM にまつわるもの」として、承認のスタンプ、チェックマーク、猫のイラスト、肉球のスタンプの 4 案を並べ、Koki さんが肉球のスタンプを選びました。

肉球の形は「若干バランスがきもい」と言われ、指の並び、大きさ、主球の形を変えた案を並べ直して、「肉球の下に LGTM」に決まりました。32px 以下は文字を読めないので、肉球だけにしています。

![アイコンの案（写真は Koki さんの家の猫）](images/store-publishing-icon-options.png)

![肉球の形の調整](images/store-publishing-paw-tweaks.png)

## つまずき

- ドメインを変えたあと、Releases の ZIP が古いままだった。拡張の接続先は ZIP に焼き込まれるので、接続先を変えたら version も上げる必要がある（CLAUDE.md に書いた）。
- Claude in Chrome で GitHub の ▾（選択画面の iframe）を開くと、そのタブで何もできなくなった。iframe が別の拡張の `chrome-extension://` ページなので、操作が止められる。再読み込みで戻った。
- デスクトップの写真には人が写ったものも混ざっていた。アイコンには使わない。

- Google Cloud の新しいプロジェクトは `exceeded your allotted project quota` で作れなかった。削除待ちのプロジェクトも枠を使う。Koki さんが選び、削除待ちだった `lgtm-generation` を戻して使った。
- Koki さんの Chrome で Cloud Shell に長いコマンドを打ち込むと、タブが 2 回固まった。サービス アカウントへの権限の付与だけは、Cloud Console の画面から行った。GitHub の Variables 4 つも画面から登録した。

## ブログに使えそうな話

- 「AI に頼んだアイコンが適当」から、案を並べて選んでもらい、2 回直して決まるまで。比較画像（4 案、肉球の調整）を並べると伝わる。
- ストア公開で人がやること（登録料、初回提出）と、自動にできること（2 回目以降）の線引き。
- 鍵を持たない CI からの公開（Workload Identity 連携）。

## 関連

- 公開手順: `extension/PUBLISHING.md`
- [Use the Chrome Web Store API](https://developer.chrome.com/docs/webstore/using-api)
- [Service accounts](https://developer.chrome.com/docs/webstore/service-accounts)
- [google-github-actions/auth](https://github.com/google-github-actions/auth)
