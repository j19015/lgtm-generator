import { Link } from "@void/react";
import { CodeBlock, DocsHeader, DocsNote, DocsRow, DocsSection, DocsTable, DocsToc } from "../../components/docs";
import rawVersion from "../../action/VERSION?raw";
import type { Props } from "./github-action.server";
import "./mcp.css";

// GitHub Action（action/）の使い方。チームで入れる人と、社内で許可する人（セキュリティの窓口）の両方に向ける。
// 構成と中身は、ペルソナでの検証の結果から決めた（docs/devlog/2026-12-15/activation-personas.md）。
// 入力や動きを変えたら、action/README.md（英語）・/llms.txt・README もそろえる
const TAG = `action-v${rawVersion.trim()}`;
const REPO = "https://github.com/j19015/lgtmkit";

const WORKFLOW = `name: LGTM image
on:
  pull_request_review:
    types: [submitted]

permissions:
  pull-requests: write

jobs:
  lgtm:
    if: github.event.review.state == 'approved'
    runs-on: ubuntu-latest
    timeout-minutes: 2
    concurrency:
      group: lgtmkit-\${{ github.event.pull_request.number }}
    steps:
      - uses: j19015/lgtmkit/action@${TAG}
`;

const WITH = `      - uses: j19015/lgtmkit/action@${TAG}
        with:
          include-bots: true   # AI レビュアーの Approve にも貼る
          skip-label: quiet    # このラベルの PR には貼らない`;

const PIN = `      - uses: j19015/lgtmkit/action@<コミット SHA> # ${TAG}`;

export default function GithubActionDocs({ sample }: Props) {
  return (
    <>
      <DocsHeader
        eyebrow="GitHub Action"
        title="GitHub Action"
        lede="PR が Approve されたら、LGTM 画像を1枚コメントします。リポジトリにワークフローを1つ置くだけで、チームの全員の Approve に画像が付きます。"
        facts={[
          { label: "権限", value: <code>pull-requests: write</code> },
          { label: "Secret", value: "不要" },
          { label: "送る情報", value: "リポジトリの情報なし" },
          { label: "失敗したとき", value: "何もせず成功" },
        ]}
      />

      <DocsToc
        items={[
          { id: "setup", label: "入れ方" },
          { id: "options", label: "設定" },
          { id: "security", label: "社内で入れるとき" },
          { id: "faq", label: "よくある質問" },
        ]}
      />

      <figure className="docs-mcp-sample" aria-label="コメントの見本">
        <div className="docs-mcp-review">
          <p className="docs-mcp-review__head">
            <CheckIcon />
            <span>
              <strong>github-actions</strong> bot がコメントしました
            </span>
          </p>
          <div className="docs-mcp-review__body">
            {sample ? (
              <a href={sample.pageUrl}>
                <img src={sample.imageUrl} alt={`${sample.caption}（詳細ページとクレジットを開く）`} width={sample.width} height={sample.height} />
              </a>
            ) : null}
            <p>
              <small>Image from lgtmkit · click it for the photo credit</small>
            </p>
          </div>
        </div>
        <figcaption>画像はおまかせで選びます。押すと詳細ページ（写真のクレジット）に移ります。下の1行は設定で消せます。</figcaption>
      </figure>

      <DocsSection id="setup" title="入れ方">
        <p>
          リポジトリに <code>.github/workflows/lgtm.yml</code> を作り、次の内容でコミットします。次に誰かが PR を Approve したときから動きます。
        </p>
        <CodeBlock label=".github/workflows/lgtm.yml" code={WORKFLOW} />
        <p>
          社内のルールでコミット SHA での固定が必要なら、<a href={`${REPO}/releases/tag/${TAG}`}>リリースのページ</a>
          にある SHA を書きます。新しい版は <a href={`${REPO}/releases?q=action-v`}>action-v で始まるリリース</a>で出します。
        </p>
        <CodeBlock label="SHA で固定する" code={PIN} />
      </DocsSection>

      <DocsSection id="options" title="設定">
        <p>
          どれも省略できます。<code>with:</code> に書いて変えます。
        </p>
        <DocsTable head={["名前", "内容"]}>
          <DocsRow name="source">
            <code>commons</code>（既定）は Wikimedia Commons の写真だけ、<code>all</code> は審査を通った利用者の投稿も含めます
          </DocsRow>
          <DocsRow name="skip-label">
            このラベルが付いた PR には貼りません。既定は <code>no-lgtm-image</code>
          </DocsRow>
          <DocsRow name="include-bots">
            <code>true</code> にすると、ボットの Approve にも貼ります。既定は <code>false</code>。ただし GitHub は、ワークフローの <code>GITHUB_TOKEN</code>{" "}
            で行った Approve ではほかのワークフローを動かしません。AI レビュアーの Approve に貼れるのは、GitHub App などのトークンで Approve しているときだけです
          </DocsRow>
          <DocsRow name="once-per-pr">
            既定の <code>true</code> では、1つの PR に1枚までです。<code>false</code> にすると Approve のたびに貼ります
          </DocsRow>
          <DocsRow name="footer">
            画像の下の「Image from lgtmkit」の1行。<code>false</code> で消せます
          </DocsRow>
          <DocsRow name="base-url">
            画像を取りに行く先。既定は <code>https://lgtmkit.com</code>
          </DocsRow>
        </DocsTable>
        <CodeBlock label="設定の例" code={WITH} />
        <p>
          承認した人がレビューの本文に自分で画像を貼っていたときは、重ねて貼りません。本文に <code>[skip lgtm]</code> と書くと、その Approve には貼りません。
        </p>
      </DocsSection>

      <DocsSection id="security" title="社内で入れるとき">
        <p>外部の Action を許可するときに確かめられることを、まとめておきます。</p>
        <DocsTable head={["項目", "内容"]}>
          <DocsRow name="権限">
            <code>pull-requests: write</code> だけです。PR のコードは checkout せず、<code>pull_request_target</code> も使いません
          </DocsRow>
          <DocsRow name="中身">
            bash・curl・jq・gh だけの composite Action です（GitHub のランナーに入っています）。ほかの Action も npm も使いません。<a href={`${REPO}/tree/main/action`}>全文（100 行ほど）</a>をそのまま読めます
          </DocsRow>
          <DocsRow name="外への通信">
            <code>https://lgtmkit.com/api/images/random?source=commons</code> への GET が1回だけです。リポジトリ名・PR の中身・トークンは送りません（届くのはランナーの IP アドレスと、User-Agent の <code>lgtmkit-action</code> だけです）
          </DocsRow>
          <DocsRow name="lgtmkit が保存するもの">
            ありません。IP アドレスも保存しません（回数の制限には、ソルト付きのハッシュだけを使います）
          </DocsRow>
          <DocsRow name="画像の表示">
            PR の画像は GitHub の画像の中継（camo）を通して表示されるので、PR を見た人の IP アドレスや閲覧元は lgtmkit に届きません
          </DocsRow>
          <DocsRow name="画像の中身">
            既定では Wikimedia Commons の CC0・パブリックドメイン・CC BY の写真だけを使い、ライセンスはサーバーで Commons から確かめています。文字は LGTM・SHIP IT・APPROVED などの決まったものだけです
          </DocsRow>
          <DocsRow name="画像が外されたとき">
            通報などで画像を公開から外すと、その画像を貼ったコメントでは画像が表示されなくなります（リンクは詳細ページの「見つかりません」になります）
          </DocsRow>
          <DocsRow name="止め方">
            PR ごとならラベル（<code>no-lgtm-image</code>）かレビューの本文の <code>[skip lgtm]</code>、全体ならワークフローのファイルを消します。貼ったコメントには <code>&lt;!-- lgtmkit-action --&gt;</code> の印が付くので、あとから探せます
          </DocsRow>
          <DocsRow name="失敗したとき">
            lgtmkit に届かない、コメントできないなど、どこで止まってもジョブは成功のまま終わり、理由を notice に出します
          </DocsRow>
        </DocsTable>
        <DocsNote>
          フォークからの PR では、GitHub の仕様でトークンが読み取りだけになり、コメントできません（そのときは何もせずに終わります）。外部のコントリビューターがフォークから PR を送る OSS では、ほとんど貼れません。同じリポジトリのブランチで PR を出すチーム向けです。
        </DocsNote>
      </DocsSection>

      <DocsSection id="faq" title="よくある質問">
        <div className="docs-mcp-faq">
          <h3>お金はかかりますか</h3>
          <p>lgtmkit はかかりません。Actions の実行時間は数秒です（private リポジトリでは、GitHub の無料枠の分数を使います）。</p>
          <h3>Actions の一覧に「cancelled」の実行が出ます</h3>
          <p>同じ PR で続けて Approve されたとき、待っていた実行を <code>concurrency</code> が取り消した印です。2 枚貼られるのを防いでいるだけなので、気にしなくて大丈夫です。</p>
          <h3>「LGTM」とコメントしたときにも貼れますか</h3>
          <p>
            いまは Approve のときだけです。コメントの言葉に反応すると、関係のない会話でも貼られやすいためです。手で貼るときは <Link href="/">ギャラリー</Link>か
            <Link href="/extension">Chrome 拡張</Link>を使ってください。
          </p>
          <h3>AI のレビューと一緒に使えますか</h3>
          <p>
            <code>include-bots: true</code> にすると、ボットの Approve にも貼ります。AI に自分で選ばせたいときは <Link href="/docs/mcp">MCP</Link> が向いています。
          </p>
          <h3>Action を許可できない組織では</h3>
          <p>
            上のワークフローの <code>steps</code> に、<a href={`${REPO}/blob/main/action/post.sh`}>post.sh</a> の中身を <code>run:</code> として貼り、<code>env</code> に <code>{"GH_TOKEN: ${{ github.token }}"}</code> を渡しても動きます。
          </p>
        </div>
        <DocsNote>
          不具合や要望は <a href={`${REPO}/issues`} rel="noopener">GitHub の Issues</a> へどうぞ。画像の利用は<Link href="/terms">利用規約</Link>に従います。
        </DocsNote>
        <p className="docs-next">
          次に読む: <Link href="/docs/mcp">MCP</Link>・<Link href="/docs/api">REST API</Link>
        </p>
      </DocsSection>
    </>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path d="M3 8.4l3.2 3.1L13 4.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
