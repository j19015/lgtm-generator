# 秘密の値は Koki さんが貼る

- 日付: 2026-12-14
- PR: なし（PR #3・#5 のデプロイの準備）
- スレッド: Cloudflare デプロイ用トークンを作成

## ひとことで

トークンや Client Secret が要る場面では、Claude が Koki さんの Chrome で画面を開いて入力欄まで埋め、最後のボタンと秘密の値の貼り付けだけを Koki さんがする分担にしました。値は 1Password に保存し、チャットには一度も貼っていません。

## やったこと

- 13:33 Koki さんが「トークンは作る必要があるのかな。作るところまで進めて。1Password に入れるのでタイトルも考えて」と依頼。Cloudflare コネクタには発行の権限がないため、作れるのはダッシュボードからだけだと回答し、1Password の登録案（タイトル、種類、メモ）も出す。
- 13:33 Koki さんが「Chrome で進めて、手元の PC で」と依頼。
- 13:35 Claude が Koki さんの Chrome で Cloudflare の API Tokens 画面を開き、「Edit Cloudflare Workers」テンプレートで設定して、作成の直前で止める。
- 13:36 Koki さんが「トークンを作成する」を押し、1Password に保存。
- 13:36 Claude が GitHub の Secret 追加画面を開き、Name に `CLOUDFLARE_API_TOKEN` を入力。Koki さんが値を貼って登録。
- 13:38 `CLOUDFLARE_ACCOUNT_ID` も同じ画面に入力しておき、Koki さんが「Add secret」を押す。
- 14:04 Openverse のキー（`OPENVERSE_CLIENT_ID` / `OPENVERSE_CLIENT_SECRET`）も同じやり方で登録。値は Koki さんのターミナルにだけあり、「それぞれ値はどれ？」と聞かれて、curl の返り値の JSON のどの項目かを説明した。
- 14:06 GitHub の画面で secrets が 4 つそろったことを確かめ、開いたタブを閉じる。
- 15:02 ログイン用の GitHub OAuth App も同じ流れ。Claude が「Register a new OAuth app」の画面に名前・URL・Callback を入力しておき、Koki さんが登録して Client ID と Secret を 1Password に保存。
- 15:05 `AUTH_GITHUB_CLIENT_ID` / `AUTH_GITHUB_CLIENT_SECRET` の追加画面を 2 タブで用意。Claude が一覧を見て「まだ登録されていない」と気づき、登録を確かめてから PR #5 をマージ（secrets はデプロイのときに Worker に入るため、この順番にした）。

## トークンの設定

- 名前: `lgtm-generator-github-actions-deploy`、有効期限なし、IP 制限なし
- 対象: Koki さんのアカウントだけ
- 権限: 「Edit Cloudflare Workers」テンプレート（Workers スクリプト、R2、KV など）に D1 の編集を追加
- テンプレートのゾーンの権限（Workers Routes）は外しました。workers.dev へのデプロイには使わないためです。独自ドメインを付けるステップ 4 で足します。
- Images binding 用の権限の項目は一覧にありませんでした。結果として、追加の権限なしで文字の焼き込みは動きました。

## 判断と理由

- 秘密の値は人だけが扱うようにしました。Claude は値を見ず、チャットにも残りません。Koki さんは 1Password に保存する前提です。
- 秘密ではないアカウント ID は、Claude が入力しておくことにしました。
- Koki さんはこの分担を気に入り、OAuth App のときは自分から「画面まで開いて登録して」と頼んでいます。

## つまずき

- この環境（クラウドのコンテナ）からは Openverse の API に通信できず、キー登録の curl は Koki さんの端末で実行してもらいました。
- 後の調査スレッドで、Claude が Koki さんの Chrome で既存の LGTM サイトを 4 ページ開いていました。Koki さんから「調査系はあなたの仮想 PC でやって。危険なサイトもあると思うので」と指示があり、以後の Web 調査はクラウド側で行い、Koki さんの Chrome はアカウント操作の準備だけに使うことにしました。

## ブログに使えそうな話

- AI にブラウザ操作を任せつつ、秘密の値には触らせない分担。
- 1Password に保存する前提で、AI にタイトルとメモまで考えさせる。
- 「手元のブラウザは信頼できるサイトの操作だけ、調査はクラウド」という線引き。

## 関連

- [Actions secrets の説明（README のデプロイの節）](../../../README.md#デプロイ)
