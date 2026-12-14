# リポジトリ名を lgtmkit に変える

- 日付: 2026-12-14
- PR: #22
- スレッド: リポジトリ名を lgtmkit に変える

## ひとことで

GitHub のリポジトリ名を `j19015/lgtm-generator` から `j19015/lgtmkit` に変えました。サイト名（lgtmkit.com）とそろえて、探しやすくするためです。Cloudflare の Worker・D1・R2 の名前は `lgtm-generator` のまま残します。

## やったこと

- 17:46 Koki さんが「リポジトリ名も lgtmkit がいいのでは」と提案し、そのまま進めることに決定。
- 17:50 リポジトリ内で GitHub の URL を書いている場所を洗い出し、`lgtmkit` に直す（フッターの GitHub リンク、`/extension` の ZIP とソースのリンク、Commons に送る User-Agent、ストア掲載文のサポート URL、`PUBLISHING.md` の手順）。
- 17:52 `gh api` で改名を試すと、この環境の proxy が設定の書き込みを止める。Koki さんの画面で改名してもらう。

## 判断と理由

- **Cloudflare のリソース名は変えない。** Worker の名前を変えると別の Worker として作り直しになり、D1・R2 も名前を変えられないため、移すには作り直しが要ります。利用者から見えるのは lgtmkit.com だけなので、名前を合わせる利点がありません。
- **過去の開発ログの URL は直さない。** GitHub が古い URL を新しい URL へ転送するので、リンクは切れません。ログは当時の記録として残します。
- **ストアへの自動提出の条件は直す必要がある。** Google Cloud の Workload Identity 連携は、GitHub が渡すトークンの `repository`（`j19015/lgtm-generator`）で許可を絞っていました。名前が変わるとトークンの値も変わり、条件に合わなくなります。GitHub の転送はここには効きません。
- **ハッシュのソルトの既定値（`lgtm-generator`）は変えない。** 変えると、通報の重複判定が今までの値と合わなくなります。

## つまずき

```
Repository settings writes are not permitted through this proxy. (HTTP 403)
```

クラウドの環境からはリポジトリの設定を書けません。改名は Koki さんの GitHub の設定画面で行います。
