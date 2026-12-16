import { Link } from "@void/react";
import { CodeBlock, DocsHeader, DocsNote, DocsRow, DocsSection, DocsTable, DocsToc } from "../../components/docs";
import { type Lang, localePath, useLang } from "../../components/i18n";
import rawVersion from "../../action/VERSION?raw";
import type { Props } from "./github-action.server";
import "./mcp.css";

// GitHub Action（action/）の使い方。チームで入れる人と、社内で許可する人（セキュリティの窓口）の両方に向ける。
// 構成と中身は、ペルソナでの検証の結果から決めた（docs/devlog/2026-12-15/activation-personas.md）。
// 入力や動きを変えたら、このページ（日本語と英語の両方。英語版は /en/docs/github-action）・action/README.md・/llms.txt・README もそろえる
// 使う人には Marketplace 用の写し j19015/lgtmkit-action（v<版> と動く v<メジャー> のタグ）を案内する。
// 正本は j19015/lgtmkit の action/ で、action-v<版> のリリースが出ると写しのワークフローが追いかける。
const VERSION = rawVersion.trim();
const TAG = `v${VERSION}`;
const MAJOR = `v${VERSION.split(".")[0]}`;
const USES = `j19015/lgtmkit-action@${MAJOR}`;
const REPO = "https://github.com/j19015/lgtmkit";
const ACTION_REPO = "https://github.com/j19015/lgtmkit-action";
const MARKETPLACE = "https://github.com/marketplace/actions/lgtmkit-lgtm-image-on-approve";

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
      - uses: ${USES}
`;

const WITH: Record<Lang, string> = {
  ja: `      - uses: ${USES}
        with:
          include-bots: true   # AI レビュアーの Approve にも貼る
          skip-label: quiet    # このラベルの PR には貼らない`,
  en: `      - uses: ${USES}
        with:
          include-bots: true   # also post on approvals by AI reviewers
          skip-label: quiet    # don't post on PRs with this label`,
};

const PIN: Record<Lang, string> = {
  ja: `      - uses: j19015/lgtmkit-action@<コミット SHA> # ${TAG}`,
  en: `      - uses: j19015/lgtmkit-action@<commit SHA> # ${TAG}`,
};

export default function GithubActionDocs({ sample }: Props) {
  const lang = useLang();
  const en = lang === "en";
  return (
    <>
      <DocsHeader
        eyebrow="GitHub Action"
        title="GitHub Action"
        lede={
          en
            ? "Comments one LGTM image when a pull request is approved. Add one workflow file to your repository, and every approval on your team gets an image."
            : "PR が Approve されたら、LGTM 画像を1枚コメントします。リポジトリにワークフローを1つ置くだけで、チームの全員の Approve に画像が付きます。"
        }
        facts={[
          { label: en ? "Permissions" : "権限", value: <code>pull-requests: write</code> },
          { label: "Secret", value: en ? "None" : "不要" },
          { label: en ? "Data sent" : "送る情報", value: en ? "Nothing about your repo" : "リポジトリの情報なし" },
          { label: en ? "On failure" : "失敗したとき", value: en ? "Does nothing, passes" : "何もせず成功" },
        ]}
      />

      <DocsToc
        items={[
          { id: "setup", label: en ? "Setup" : "入れ方" },
          { id: "options", label: en ? "Options" : "設定" },
          { id: "security", label: en ? "Security review" : "社内で入れるとき" },
          { id: "faq", label: en ? "FAQ" : "よくある質問" },
        ]}
      />

      <figure className="docs-mcp-sample" aria-label={en ? "Example comment" : "コメントの見本"}>
        <div className="docs-mcp-review">
          <p className="docs-mcp-review__head">
            <CheckIcon />
            {en ? (
              <span>
                <strong>github-actions</strong> bot commented
              </span>
            ) : (
              <span>
                <strong>github-actions</strong> bot がコメントしました
              </span>
            )}
          </p>
          <div className="docs-mcp-review__body">
            {sample ? (
              <a href={sample.pageUrl}>
                <img
                  src={sample.imageUrl}
                  alt={en ? `${sample.caption} (opens the detail page and photo credit)` : `${sample.caption}（詳細ページとクレジットを開く）`}
                  width={sample.width}
                  height={sample.height}
                />
              </a>
            ) : null}
            <p>
              <small>Image from lgtmkit · click it for the photo credit</small>
            </p>
          </div>
        </div>
        <figcaption>
          {en
            ? "The image is picked at random. Clicking it opens the detail page with the photo credit. The line below the image can be turned off."
            : "画像はおまかせで選びます。押すと詳細ページ（写真のクレジット）に移ります。下の1行は設定で消せます。"}
        </figcaption>
      </figure>

      <DocsSection id="setup" title={en ? "Setup" : "入れ方"}>
        {en ? (
          <p>
            Create <code>.github/workflows/lgtm.yml</code> in your repository with the content below and commit it. It runs the next time someone approves a PR.
          </p>
        ) : (
          <p>
            リポジトリに <code>.github/workflows/lgtm.yml</code> を作り、次の内容でコミットします。次に誰かが PR を Approve したときから動きます。
          </p>
        )}
        <CodeBlock label=".github/workflows/lgtm.yml" code={WORKFLOW} />
        {en ? (
          <p>
            <code>{MAJOR}</code> follows the latest {MAJOR}.x release. If your organization requires pinning to a commit SHA, use the SHA on the{" "}
            <a href={`${ACTION_REPO}/releases/tag/${TAG}`}>release page</a>. It is also listed on the <a href={MARKETPLACE}>GitHub Marketplace</a>.
          </p>
        ) : (
          <p>
            <code>{MAJOR}</code> は {MAJOR}.x の最新の版を指します。社内のルールでコミット SHA での固定が必要なら、
            <a href={`${ACTION_REPO}/releases/tag/${TAG}`}>リリースのページ</a>にある SHA を書きます。<a href={MARKETPLACE}>GitHub Marketplace</a> にも載っています。
          </p>
        )}
        <CodeBlock label={en ? "Pin to a SHA" : "SHA で固定する"} code={PIN[lang]} />
      </DocsSection>

      <DocsSection id="options" title={en ? "Options" : "設定"}>
        {en ? (
          <p>
            All optional. Set them under <code>with:</code>.
          </p>
        ) : (
          <p>
            どれも省略できます。<code>with:</code> に書いて変えます。
          </p>
        )}
        {en ? (
          <DocsTable head={["Name", "Description"]}>
            <DocsRow name="source">
              <code>commons</code> (default) uses only Wikimedia Commons photos; <code>all</code> also includes user uploads that passed review
            </DocsRow>
            <DocsRow name="skip-label">
              Don’t post on PRs with this label. Default <code>no-lgtm-image</code>
            </DocsRow>
            <DocsRow name="include-bots">
              Set to <code>true</code> to also post on approvals by bots. Default <code>false</code>. Note that GitHub doesn’t trigger other workflows for approvals made
              with a workflow’s <code>GITHUB_TOKEN</code>, so this only works for AI reviewers that approve with a GitHub App or similar token
            </DocsRow>
            <DocsRow name="once-per-pr">
              With the default <code>true</code>, at most one image per PR. Set to <code>false</code> to post on every approval
            </DocsRow>
            <DocsRow name="footer">
              The “Image from lgtmkit” line under the image. Set to <code>false</code> to remove it
            </DocsRow>
            <DocsRow name="language">
              Language of that line: <code>en</code> (default) or <code>ja</code>. It links to the docs in the same language
            </DocsRow>
            <DocsRow name="base-url">
              Where to get images from. Default <code>https://lgtmkit.com</code>
            </DocsRow>
          </DocsTable>
        ) : (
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
            <DocsRow name="language">
              その1行の言語。<code>en</code>（既定）か <code>ja</code>。<code>ja</code> にすると「画像: lgtmkit · 押すと写真のクレジットを見られます」になり、日本語の説明にリンクします
            </DocsRow>
            <DocsRow name="base-url">
              画像を取りに行く先。既定は <code>https://lgtmkit.com</code>
            </DocsRow>
          </DocsTable>
        )}
        <CodeBlock label={en ? "Example" : "設定の例"} code={WITH[lang]} />
        {en ? (
          <p>
            If the approver already pasted an image in the review body, it won’t add another. Write <code>[skip lgtm]</code> in the review body to skip that
            approval.
          </p>
        ) : (
          <p>
            承認した人がレビューの本文に自分で画像を貼っていたときは、重ねて貼りません。本文に <code>[skip lgtm]</code> と書くと、その Approve には貼りません。
          </p>
        )}
      </DocsSection>

      <DocsSection id="security" title={en ? "Security review" : "社内で入れるとき"}>
        <p>
          {en
            ? "What you can check before allowing a third-party Action in your organization."
            : "外部の Action を許可するときに確かめられることを、まとめておきます。"}
        </p>
        {en ? (
          <DocsTable head={["Item", "Details"]}>
            <DocsRow name="Permissions">
              Only <code>pull-requests: write</code>. It doesn’t check out PR code and doesn’t use <code>pull_request_target</code>
            </DocsRow>
            <DocsRow name="Contents">
              A composite Action using only bash, curl, jq, and gh (preinstalled on GitHub runners). No other Actions and no npm. You can read{" "}
              <a href={`${REPO}/tree/main/action`}>the whole thing (about 100 lines)</a>
            </DocsRow>
            <DocsRow name="Network">
              One GET to <code>https://lgtmkit.com/api/images/random?source=commons</code>. It doesn’t send the repository name, PR contents, or tokens (only the runner’s
              IP address and the User-Agent <code>lgtmkit-action</code> reach lgtmkit)
            </DocsRow>
            <DocsRow name="Stored by lgtmkit">
              Nothing. IP addresses aren’t stored either (rate limiting uses only salted hashes)
            </DocsRow>
            <DocsRow name="Image display">
              Images in PRs are shown through GitHub’s image proxy (camo), so the IP addresses and referrers of people viewing the PR never reach lgtmkit
            </DocsRow>
            <DocsRow name="Image content">
              By default only CC0, public domain, and CC BY photos from Wikimedia Commons, with licenses verified against Commons on the server. Captions are fixed
              phrases such as LGTM, SHIP IT, and APPROVED
            </DocsRow>
            <DocsRow name="Removed images">
              If an image is taken down (for example after a report), it stops showing in comments that used it (the link goes to a “not found” detail page)
            </DocsRow>
            <DocsRow name="Turning it off">
              Per PR, use the label (<code>no-lgtm-image</code>) or <code>[skip lgtm]</code> in the review body; for everything, delete the workflow file. Posted
              comments carry the marker <code>&lt;!-- lgtmkit-action --&gt;</code> so you can find them later
            </DocsRow>
            <DocsRow name="On failure">
              Wherever it stops (lgtmkit unreachable, can’t comment, and so on), the job still passes and the reason is shown as a notice
            </DocsRow>
          </DocsTable>
        ) : (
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
        )}
        {en ? (
          <DocsNote>
            On PRs from forks, GitHub gives a read-only token, so it can’t comment (it exits without doing anything). In open source projects where outside
            contributors send PRs from forks, it will rarely post. It’s built for teams that open PRs from branches in the same repository.
          </DocsNote>
        ) : (
          <DocsNote>
            フォークからの PR では、GitHub の仕様でトークンが読み取りだけになり、コメントできません（そのときは何もせずに終わります）。外部のコントリビューターがフォークから PR を送る OSS では、ほとんど貼れません。同じリポジトリのブランチで PR を出すチーム向けです。
          </DocsNote>
        )}
      </DocsSection>

      <DocsSection id="faq" title={en ? "FAQ" : "よくある質問"}>
        {en ? (
          <div className="docs-mcp-faq">
            <h3>Does it cost anything?</h3>
            <p>Not for lgtmkit. The Actions run takes a few seconds (in private repositories it uses minutes from your GitHub free allowance).</p>
            <h3>I see “cancelled” runs in the Actions list</h3>
            <p>
              When a PR is approved several times in a row, <code>concurrency</code> cancels the waiting run. It only prevents two images from being posted, so you can
              ignore it.
            </p>
            <h3>Can it post when someone comments “LGTM”?</h3>
            <p>
              Only on approvals for now. Reacting to words in comments would post images in unrelated conversations too. To paste one by hand, use the{" "}
              <Link href="/en">gallery</Link> or the <Link href="/en/extension">Chrome extension</Link>.
            </p>
            <h3>Does it work with AI reviews?</h3>
            <p>
              With <code>include-bots: true</code> it also posts on approvals by bots. If you want the AI to pick the image itself,{" "}
              <Link href={localePath(lang, "/docs/mcp")}>MCP</Link> is a better fit.
            </p>
            <h3>What if my organization doesn’t allow third-party Actions?</h3>
            <p>
              Paste the contents of <a href={`${REPO}/blob/main/action/post.sh`}>post.sh</a> into the workflow’s <code>steps</code> as <code>run:</code>, and pass{" "}
              <code>{"GH_TOKEN: ${{ github.token }}"}</code> in <code>env</code>. That works too.
            </p>
          </div>
        ) : (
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
        )}
        {en ? (
          <DocsNote>
            Report bugs or request features in{" "}
            <a href={`${REPO}/issues`} rel="noopener">
              GitHub Issues
            </a>
            . Use of the images follows the <Link href="/en/terms">terms of use</Link>.
          </DocsNote>
        ) : (
          <DocsNote>
            不具合や要望は <a href={`${REPO}/issues`} rel="noopener">GitHub の Issues</a> へどうぞ。画像の利用は<Link href="/terms">利用規約</Link>に従います。
          </DocsNote>
        )}
        <p className="docs-next">
          {en ? "Next: " : "次に読む: "}
          <Link href={localePath(lang, "/docs/mcp")}>MCP</Link>
          {en ? " · " : "・"}
          <Link href={localePath(lang, "/docs/api")}>REST API</Link>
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
