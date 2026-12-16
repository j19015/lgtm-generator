# あらゆる角度からセキュリティを点検する

- 日付: 2026-12-15
- PR: #65
- スレッド: あらゆる角度からセキュリティを点検する

## ひとことで

前日の点検（PR #25、回数の制限まわり）の後に増えた機能も含めて、サーバー・画面と Chrome 拡張・CI とリポジトリの 3 方向から点検し直しました。一番大きかったのは「ほかのサイトに数行の JavaScript を置くと、そのページを開いた人のブラウザから通報を送らせて、ギャラリーの画像をまとめて非公開にできる」穴です。書き込みの API で `Origin` を確かめるようにしてふさぎました。

## やったこと

- 11:00 Koki さんから「あらゆる角度からセキュリティチェックをして」。前回の点検の記録（devlog 2026-12-14 の security-audit）とメモを読み、範囲を 3 つに分けて subagent に同時に読ませた（サーバー・API・ログイン／画面・拡張／CI・依存・リポジトリ設定）。
- 11:05 3 つの報告を、コードを読み直して確かめた。重さはアカウントが Workers Paid であることと、本番の公開画像の数（92 枚）で付け直した。
- 11:10 直した（下の表）。
- 11:30 ローカルで確かめた。ほかのサイトの `Origin` からの通報・コピー・作成・MCP が 403、このサイトと `chrome-extension://` と `Origin` 無しは通る。通報を 24 時間で 20 件入れたあとは、3 件集まっても公開のまま、ログに `[report] auto-hide budget exceeded` が出る。隠れた画像と同じ写真・文字で作ろうとすると 400。

| 重さ | 見つけたこと | 直し方 |
| --- | --- | --- |
| 高 | 通報はログイン不要で、`text/plain` の本文でも受け付けていた。ほかのサイトが `fetch(..., { mode: "no-cors" })` で訪問者のブラウザから通報を送らせると、訪問者ごとに IP が違うので「別々の人から 3 件」がすぐ集まる | 書き込みの API で `Origin` を確かめる（`src/origin.ts`、`middleware/01.security.ts`）。MCP の確認と同じ関数にまとめた |
| 高 | IPv6 の /48 を 1 つ借りると、/64 が 65,536 個あり、別人を名乗って通報できる | サイト全体の通報が 24 時間で 20 件を超えたら、自動では隠さずに管理者の確認を待つ |
| 中 | 「ネットの写真」から作る LGTM は、確認なしですぐ一覧に出る。Commons には CC0 やパブリックドメインの裸体・流血の写真もある | 利用者が選んだ写真は、作ったあと Workers AI（投稿と同じ Clef）でチェックし、性的・暴力・差別に当たれば保存しない。断ったことは行で残し、同じ写真でもう一度 AI を使わせない |
| 中 | ほかのサイトから「作る」を送らせると、1 日の上限（80 枚）を数人分で使い切れる | `Origin` の確認で同時にふさがった |
| 低 | 隠れた画像や断った画像と同じ写真・文字で作ると、その画像の情報が返っていた | 公開中のものだけを返し、ほかは 400 |
| 低 | 通報で隠れた投稿を、投稿者が消すと画像と通報が消えた（証拠が残らない） | 通報で隠れているあいだは 409 で断る |
| 低 | 手動のデプロイ（workflow_dispatch）と MCP Registry への公開が、main 以外のブランチからも動かせた | どちらも `if: github.ref == 'refs/heads/main'` |
| 低 | 稼働監視が「題が同じ Issue」を自分のものとみなしていた。だれでも同じ題の Issue を立てて、障害の通知を止められる | `github-actions[bot]` が立てたものだけを見る |
| 低 | 拡張が API の `id` と `caption` をそのまま Markdown に入れていた。値が壊れていると、画像の書き方を抜け出してリンクや @メンションを混ぜられる | `id` と `caption` の形を確かめ、合わないものは使わない（保存した値も読むときに確かめる）。次に版を上げたときに配られる |
| 低 | `.gitignore` に Wrangler のローカルの秘密（`.dev.vars`）が無い | 足した |

## 判断と理由

- `Origin` の確認は、Go 1.25 の `http.CrossOriginProtection` と OWASP の CSRF 対策（標準のヘッダーで送り元を確かめる）にならった。ブラウザは別オリジンへの POST に必ず `Origin` を付けるので、付いていて違うものだけを断る。`Origin` が無いもの（curl、サーバーからの呼び出し）は、ブラウザを踏み台にできないので通す。公開 API を使う外の道具は壊さない。
- `Sec-Fetch-Site` も見る案はやめた。拡張の service worker からの送信でどう付くかがブラウザで違い、`Origin`（`chrome-extension://…`）の方が確か。
- 通報の上限は「1 件ごとに確かめる」より「全体の数で止める」にした。ふだんの通報は 1 日に数件も無いので、20 件を超えるのは攻撃か大きな事故で、そのときは人が見るのが正しい。確認待ち（限定公開）の画像は今までどおり 1 件で隠す（一覧に出ていないので、まとめて狙えない）。
- 写真の自動チェックで見るのは性的・暴力・差別だけ。顔やロゴは Commons のライセンスと説明で確かめているので、投稿と同じ基準にすると普通の写真まで断ってしまう。AI のチェックに失敗したときは通す（cron の写真と同じ扱い。止めると Workers AI の障害で「作る」が全部止まる）。
- 重さの付け直し: subagent は「D1 の無料枠を使い切らせてサイトを止められる」を高としたが、このアカウントは Workers Paid（D1 の読み取りは月 250 億行込み）で、公開画像は 92 枚。1 回のシャッフルや検索で読むのは 200 行ほどなので、止めるには何千万回も送る必要がある。低として残した。

## Koki さんの画面でしかできないこと

- Cloudflare のデプロイ用トークン（`lgtm-generator-github-actions-deploy`）に期限を付け、要らない権限を外す。このアカウントには uchinoko と kt-tech-blog もあり、今のトークンはそれらの Worker と D1 も触れる。
- GitHub の Settings > Environments に `production` を作って main だけに絞り、Cloudflare のトークンをそこへ移す（実際には deploy.yml を先に変えた。下の「その後」）。
- Settings > Rules でタグ `extension-v*` の削除と書き換えを禁止し、Releases を書き換え不可（immutable releases）にする。
- 使っていない `OPENVERSE_CLIENT_ID` / `OPENVERSE_CLIENT_SECRET` を GitHub の secrets から消し、Openverse の鍵も取り消す。
- Settings > Actions > General で、workflow の既定の権限を読み取りだけにし、「Actions に PR の作成と承認を許す」を外す。Secret scanning と push protection を有効にする。

## その後: Koki さんの画面での設定（18:00 ごろ）

Koki さんの Chrome に画面を用意し、選ぶところまでをこちらで入れて、確定のボタンだけ Koki さんが押した。

- Cloudflare のデプロイ用トークン: 期限を 2027-12-15 にし、使っていない Pages・Containers・Agents・Builds・KV の権限を外した（15 → 9）。最初に「1年」だけを頼んだら、選ばずに「更新」が押されて何も変わらなかった。選択はこちらで済ませ、押すのは 1 か所にした方が早かった。
- WAF（無料）: Koki さんの「セキュリティはしっかりしたい」を受けて、回数制限ルール（1 IP から 10 秒に 60 回で 10 秒ブロック、`/i/` と静的ファイルは除く）と、攻撃用のパスを断るカスタムルールを入れた。Bot Fight Mode は、GitHub の camo（PR の画像を取りに来る）や API・MCP の利用者まで止め、無料プランでは例外を作れないので入れていない。
- GitHub: Actions の既定の権限と Secret scanning は確かめたら推奨どおりだった。Openverse の secrets を削除、`extension-v*` のタグを守るルールセットと Release immutability を有効にした。
- production Environment: `CLOUDFLARE_API_TOKEN` は値を読み出せないので、トークンを作り直して（roll）新しい値を Environment に入れる。先に deploy.yml に `environment: production` を足す（Environment に secret が無いあいだは、今のリポジトリの secret が使われるので止まらない）。
- 仕上げ: トークンを roll して新しい値を production Environment に入れ、リポジトリの `CLOUDFLARE_API_TOKEN` は削除した。いまトークンは main からの production デプロイでしか読めない。新しいトークンで通るかは、この追記の PR（#72）のマージ後のデプロイで確かめる。

## 見送ったもの

- バージョンごとの確認用 URL（`preview_urls`）。古い版のコードが本番の D1・R2 のまま動き続けるが、Void がデプロイ前の確認に使う。古い版を消す運用を決めてからにする。
- CSP の強制。試験運用（Report-Only）の 1 週間が終わってから（docs/operations.md）。
- `HASH_SALT` が無いときの既定値が公開されている。deploy.yml が毎回入れているので、今は起きない。

## ブログに使えそうな話

- 「ログイン不要の書き込み」と「IP で数える」は、ほかのサイトに置いたスクリプトで訪問者のブラウザを借りられると、両方まとめて崩れる。CORS は読み取りを止めるだけで、送信は止めない（no-cors）。
- 点検を 3 つの視点に分けて同時に読ませ、重さはアカウントの契約と本番のデータ量で付け直した。

## 関連

- 前回の点検: [2026-12-14 security-audit](../2026-12-14/security-audit.md)（PR #25）
- OWASP Cross-Site Request Forgery Prevention Cheat Sheet（Verifying Origin With Standard Headers）
- Go の `net/http.CrossOriginProtection`（Go 1.25）
