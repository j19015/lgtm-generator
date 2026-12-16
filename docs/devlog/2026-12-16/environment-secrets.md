# 本番の秘密の値を GitHub の Environment にまとめる

- 日付: 2026-12-16
- PR: （このログを含む PR）
- スレッド: 本番の secret を Environment に移す

## ひとことで

GitHub ログイン用の `AUTH_GITHUB_CLIENT_ID`・`AUTH_GITHUB_CLIENT_SECRET` と `HASH_SALT` を、リポジトリの secret から `production` Environment の secret に移しました。これで本番の秘密の値は全部、main からしか読めない場所に入りました。リポジトリ直下に残したのは、秘密ではない `CLOUDFLARE_ACCOUNT_ID` だけです。

## やったこと

- 10:08 コーディネーターが残りの作業を3つ挙げ、Koki さんが「したの三つ進めていいよ」と答えました。そのうちの1つです。
- 10:10 deploy.yml を読みました。デプロイのジョブは 2026-12-15 から `environment: production` で動いていて、Cloudflare のトークンはもう Environment にありました。Environment の secret は同じ名前のリポジトリの secret より優先されるので、secret の参照は書き換えずに、置き場所を移すだけで済みます。
- 10:11 Koki さんの Chrome で GitHub を開くと、1つ目のブラウザは別のアカウントでログインしていて、設定画面が 404 でした。2つ目のブラウザで進めました。
- 11:08〜11:12 Koki さんの「入力寸前まで進めてくれ」に合わせて、Claude が「Add environment secret」を開き、名前を入れて Value 欄にカーソルを置くところまで進めました。Koki さんが 1Password から値を貼って保存しました。
- 11:14〜11:15 リポジトリの secret 3つを、Claude が削除の確認まで出し、Koki さんが「Yes, delete this secret」を押しました。
- 11:20 deploy.yml の「Sync secrets」を直しました。値が無いときは黙って飛ばしていたのを、警告（`::warning::`）を出すようにしました。Environment に入れ忘れても、ログで気づけます。

## 判断と理由

- 参考にしたのは GitHub の公式の説明です（下の「関連」）。Environment の secret は、その Environment を使うジョブしか読めません。この Environment は main からしか使えない設定なので、ほかのブランチのワークフローからは値が見えません。
- `CLOUDFLARE_ACCOUNT_ID` は秘密ではない（設定ファイルにも書いてある値）ので、リポジトリに残しました。
- 値が無いときにデプロイを失敗させる案もありました。けれど Worker には前の値が入っているので、飛ばしてもサイトは動きます。止めるより、警告を出して動かし続ける方を選びました。
- 移す順番は「Environment に足す → リポジトリから消す」にしました。逆にすると、その間に走ったデプロイで値が抜けるからです（飛ばすだけなので実害はありませんが、念のためです）。

## つまずき

- `HASH_SALT` の値が 1Password に保存されていませんでした。2026-12-14 に登録したときに残していなかったようです。新しいランダムな値を作り、1Password に保存してから貼る手順にしました。ソルトが変わると、連投の制限と通報の重複判定に使うハッシュが変わるので、それぞれ一度だけ数え直しになります。ほかへの影響はありません。
- 1Password で「これかな？」と出てきた項目が、Cloudflare のデプロイ用トークンでした。名前が似ているので、項目名に何の値かを書いておくと迷いません。
- この環境の `gh api` では、secret と Environment の設定は読み書きできません（proxy が 403 を返す）。画面は Koki さんのブラウザで開きました。

## ブログに使えそうな話

- 「秘密の値をどこに置くか」は、作った直後より、少し落ち着いてから見直すと気づけます。最初はリポジトリの secret に全部入れ、点検のたびに Environment へ寄せていきました。
- 1Password に値を残していないと、移すときに困ります。登録した日に保存までやるのがおすすめです。

## 関連

- [Using secrets in GitHub Actions](https://docs.github.com/en/actions/security-for-github-actions/security-guides/using-secrets-in-github-actions)
- [Managing environments for deployment](https://docs.github.com/en/actions/managing-workflow-runs-and-deployments/managing-deployments/managing-environments-for-deployment)
- 前の点検: [security-audit-2.md](../2026-12-15/security-audit-2.md)
