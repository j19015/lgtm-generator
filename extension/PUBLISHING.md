# Chrome ウェブストアへの公開

## いつもの更新（設定が済んだあと）

1. `extension/manifest.json` の `version` を上げる。
2. PR を main に入れる。

`.github/workflows/extension.yml` が GitHub Releases に ZIP を置き、同じ ZIP をストアに上げて審査に出します。審査が通ると自動で公開されます。
結果は Actions の「Chrome extension」の実行結果（Summary）で確かめます。

鍵やトークンは GitHub に置きません。Actions が実行のたびに GitHub の身分証明（OIDC）を Google Cloud に見せ、1 時間だけ使えるトークンをもらいます（Workload Identity 連携）。
main 以外のブランチやフォークからは、トークンをもらえません。

## 最初の 1 回だけ

ストアの API は新しいアイテムを作れません。初回の提出はデベロッパー ダッシュボードで行います（貼る文言は `STORE.md`）。
そのあと、次の 3 つを設定します。

### 1. Google Cloud（Cloud Shell に貼る）

https://console.cloud.google.com/ の右上から Cloud Shell を開き、次を貼ります。`PROJECT_ID` は世界で重ならない名前にします。課金の設定は要りません。

いまは `lgtm-generation` プロジェクト（番号 740808352552）を使っています。プロジェクトの数が上限で新しく作れなかったため、削除待ちだったものを戻しました（2026-12-14）。

```sh
PROJECT_ID=lgtmkit-cws
REPO=j19015/lgtmkit

gcloud projects create "$PROJECT_ID" --name="LGTM Chrome Web Store"
gcloud config set project "$PROJECT_ID"
gcloud services enable chromewebstore.googleapis.com iamcredentials.googleapis.com sts.googleapis.com

gcloud iam service-accounts create lgtm-cws --display-name="LGTM Chrome Web Store"
SA="lgtm-cws@$PROJECT_ID.iam.gserviceaccount.com"

gcloud iam workload-identity-pools create github --location=global --display-name="GitHub Actions"
gcloud iam workload-identity-pools providers create-oidc lgtm-generator \
  --location=global --workload-identity-pool=github \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.ref=assertion.ref" \
  --attribute-condition="assertion.repository=='$REPO' && assertion.ref=='refs/heads/main'"

PN=$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')
gcloud iam service-accounts add-iam-policy-binding "$SA" \
  --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$PN/locations/global/workloadIdentityPools/github/attribute.repository/$REPO"

echo "CWS_WIF_PROVIDER=projects/$PN/locations/global/workloadIdentityPools/github/providers/lgtm-generator"
echo "CWS_SERVICE_ACCOUNT=$SA"
```

最後の 2 行の値を控えます。秘密の値ではありません。

### 2. デベロッパー ダッシュボード

- 「アカウント」の「サービス アカウント」に、上の `CWS_SERVICE_ACCOUNT` のメールアドレスを足します（1 つだけ登録できます）。
- 「設定」でパブリッシャー ID を、アイテムの「パッケージ」でアイテム ID を控えます。

### 3. GitHub の変数

リポジトリの Settings > Secrets and variables > Actions > **Variables** に 4 つ足します（Secrets ではありません）。

| 名前 | 値 |
| --- | --- |
| `CWS_WIF_PROVIDER` | 手順 1 の出力 |
| `CWS_SERVICE_ACCOUNT` | 手順 1 の出力 |
| `CWS_PUBLISHER_ID` | ダッシュボードのパブリッシャー ID |
| `CWS_ITEM_ID` | ダッシュボードのアイテム ID（32 文字） |

`CWS_ITEM_ID` が空のあいだ、ストアへの提出は飛ばされます（GitHub Releases には出ます）。

## うまくいかないとき

- Cloud Shell に長いコマンドを打ち込むと、タブが固まることがあります。そのときは Cloud Console の「IAM と管理」→「サービス アカウント」→ lgtm-cws →「アクセス権を持つプリンシパル」で、`principalSet://…/attribute.repository/j19015/lgtmkit` に「Workload Identity ユーザー」を付与します。

- リポジトリの名前を変えたあとに auth が失敗する: プロバイダ `lgtm-generator`（ID は名前を変えても旧名のまま）の「属性条件」と、lgtm-cws の `principalSet://…/attribute.repository/…` を新しい名前に直します。条件はリポジトリ名で見ているためです（2026-12-14 に `lgtm-generator` から `lgtmkit` へ改名）。

- `Permission denied` / 403: ダッシュボードにサービス アカウントが登録されているか、`CWS_PUBLISHER_ID` が合っているかを見ます。
- `unauthorized_client` など auth の失敗: main 以外から動かしていないか、`CWS_WIF_PROVIDER` が合っているかを見ます。
- アップロードが `FAILED`: 同じ `version` を 2 回上げていないかを見ます。ストアは version が上がっていない ZIP を受け付けません。
- 審査中に次の版を上げると、前の提出は取り下げられます。
