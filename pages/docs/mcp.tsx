import { Link } from "@void/react";
import { CodeBlock, DocsHeader, DocsNote, DocsRow, DocsSection, DocsTable, DocsToc } from "../../components/docs";
import { localePath, useLang } from "../../components/i18n";
import type { Props } from "./mcp.server";
import "./mcp.css";

// MCP サーバー（POST /mcp、src/mcp.ts）の使い方。構成は公開のリモート MCP の説明を参考にしている。
// Svelte（クライアントごとの設定）・Linear（頼み方の例と FAQ）・ClickHouse（頼み方とツールの対応）・
// Context7（エージェントへの頼み方）。経緯は docs/devlog/2026-12-14/mcp-server.md。
// ツールや引数を変えたら、このページ（日本語と英語の両方）と /llms.txt、README の「MCP」もそろえる。
// 英語版は /en/docs/mcp（pages/en/docs/mcp.tsx がこの部品を使う）。日本語と英語は同じ場所に並べて書く
const NAME = "lgtm";

const MEMO = {
  ja: "PR を承認するときは、lgtm の get_lgtm_image で画像を取り、返ってきた Markdown をコメントの最後に1行で貼る。",
  en: "When you approve a PR, get an image with get_lgtm_image from lgtm and paste the returned Markdown as the last line of the comment.",
};

export default function McpDocs({ mcpUrl, sample }: Props) {
  const claude = `claude mcp add --transport http --scope user ${NAME} ${mcpUrl}`;
  const claudeProject = `claude mcp add --transport http --scope project ${NAME} ${mcpUrl}`;
  const codex = `codex mcp add ${NAME} --url ${mcpUrl}`;
  const cursor = JSON.stringify({ mcpServers: { [NAME]: { url: mcpUrl } } }, null, 2);
  const lang = useLang();
  const en = lang === "en";

  return (
    <>
      <DocsHeader
        eyebrow={en ? "MCP server" : "MCP サーバー"}
        title="MCP"
        lede={
          en
            ? "Let AI agents such as Claude Code attach an LGTM image when they approve a pull request. Add one server; no API key or sign-in needed."
            : "Claude Code などの AI エージェントが PR を承認するとき、LGTM 画像を添えられます。サーバーを1つ足すだけで、キーもログインもいりません。"
        }
        facts={[
          { label: "URL", value: <code>{mcpUrl}</code> },
          { label: en ? "Transport" : "方式", value: "Streamable HTTP" },
          { label: en ? "Auth" : "認証", value: en ? "None" : "不要" },
          { label: en ? "Access" : "操作", value: en ? "Read-only" : "読み取りのみ" },
        ]}
      />

      <DocsToc
        items={[
          { id: "install", label: en ? "Install" : "入れ方" },
          { id: "usage", label: en ? "Usage" : "頼み方" },
          { id: "tools", label: en ? "Tools" : "ツール" },
          { id: "prompt", label: en ? "Prompt" : "プロンプト" },
          { id: "faq", label: en ? "FAQ" : "よくある質問" },
        ]}
      />

      <figure className="docs-mcp-sample" aria-label={en ? "Example approval comment" : "承認コメントの見本"}>
        <div className="docs-mcp-review">
          <p className="docs-mcp-review__head">
            <CheckIcon />
            {en ? (
              <span>
                <strong>AI reviewer</strong> approved these changes
              </span>
            ) : (
              <span>
                <strong>AI レビュアー</strong>が変更を承認しました
              </span>
            )}
          </p>
          <div className="docs-mcp-review__body">
            <p>
              {en
                ? "Checked the type changes and the new tests. Edge cases are handled too. Looks good."
                : "型の変更と追加したテストを確認しました。境界の値も扱えていて、問題ありません。"}
            </p>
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
          </div>
        </div>
        <figcaption>
          {en
            ? "The AI picks an image at random. Clicking it opens the detail page with the photo credit."
            : "画像は AI がおまかせで選びます。押すと詳細ページ（写真のクレジット）に移ります。"}
        </figcaption>
      </figure>

      <DocsSection id="install" title={en ? "Install" : "入れ方"}>
        {en ? (
          <p>
            Add the URL <code>{mcpUrl}</code> to your client as an MCP server. Any name works; this page uses <code>{NAME}</code>.
          </p>
        ) : (
          <p>
            使っているクライアントに、URL <code>{mcpUrl}</code> を MCP サーバーとして足します。名前は何でも構いませんが、このページでは <code>{NAME}</code>{" "}
            にしています。
          </p>
        )}

        <h3 className="docs-mcp-client">Claude Code</h3>
        <CodeBlock label={en ? "Terminal (Claude Code)" : "ターミナル（Claude Code）"} code={claude} />
        {en ? (
          <p>
            <code>--scope user</code> makes it available in every repository. To share it with your team, run it in the repository with <code>--scope project</code>{" "}
            and commit the generated <code>.mcp.json</code>.
          </p>
        ) : (
          <p>
            <code>--scope user</code> でどのリポジトリでも使えます。チームで使うなら、リポジトリで <code>--scope project</code> を付けて実行し、できた{" "}
            <code>.mcp.json</code> をコミットします。
          </p>
        )}
        <CodeBlock label={en ? "For your team" : "チームで使う"} code={claudeProject} />

        <h3 className="docs-mcp-client">{en ? "Claude (desktop and web)" : "Claude（デスクトップ・Web）"}</h3>
        {en ? (
          <ol className="docs-mcp-steps">
            <li>Open Connectors in Settings and choose “Add custom connector”.</li>
            <li>
              Enter <code>{NAME}</code> as the name and <code>{mcpUrl}</code> as the URL, then add it.
            </li>
          </ol>
        ) : (
          <ol className="docs-mcp-steps">
            <li>設定の「コネクタ」を開き、「カスタムコネクタを追加」を押します。</li>
            <li>
              名前に <code>{NAME}</code>、URL に <code>{mcpUrl}</code> を入れて追加します。
            </li>
          </ol>
        )}

        <h3 className="docs-mcp-client">Codex CLI</h3>
        <CodeBlock label={en ? "Terminal (Codex CLI)" : "ターミナル（Codex CLI）"} code={codex} />

        <h3 className="docs-mcp-client">Cursor</h3>
        {en ? (
          <p>
            Open “Add custom MCP” from “View: Open MCP Settings” in the Command Palette, and add it under <code>mcpServers</code>.
          </p>
        ) : (
          <p>
            コマンドパレットの「View: Open MCP Settings」から「Add custom MCP」を開き、<code>mcpServers</code> に足します。
          </p>
        )}
        <CodeBlock label="mcp.json" code={cursor} />

        <h3 className="docs-mcp-client">VS Code</h3>
        {en ? (
          <ol className="docs-mcp-steps">
            <li>Run “MCP: Add Server...” from the Command Palette and choose HTTP.</li>
            <li>
              Enter <code>{mcpUrl}</code> as the URL and <code>{NAME}</code> as the name.
            </li>
          </ol>
        ) : (
          <ol className="docs-mcp-steps">
            <li>コマンドパレットで「MCP: Add Server...」を選び、HTTP を選びます。</li>
            <li>
              URL に <code>{mcpUrl}</code>、名前に <code>{NAME}</code> を入れます。
            </li>
          </ol>
        )}

        <h3 className="docs-mcp-client">{en ? "Other clients" : "そのほか"}</h3>
        <p>
          {en
            ? "Any client that can add a remote MCP server over Streamable HTTP works with the same URL. See your client’s documentation for the exact setup."
            : "Streamable HTTP のリモート MCP を足せるクライアントなら、同じ URL で使えます。書き方はクライアントの説明を見てください。"}
        </p>
      </DocsSection>

      <DocsSection id="usage" title={en ? "Usage" : "頼み方"}>
        {en ? (
          <dl className="docs-mcp-asks">
            <dt>“Review this PR and approve it with an LGTM image if it looks good.”</dt>
            <dd>
              If the review finds no problems, the agent gets one image with <code>get_lgtm_image</code> and pastes it at the end of the approval comment.
            </dd>
            <dt>“Approve it with a cat LGTM image.”</dt>
            <dd>
              The agent calls <code>get_lgtm_image</code> with <code>query: "cat"</code>. If nothing matches, it gets a random image instead (when <code>caption</code> is set, it picks from that caption).
            </dd>
            <dt>“Show me a few sea otter images.”</dt>
            <dd>
              The agent lists candidates with <code>search_lgtm_images</code> and uses the Markdown of the one you choose.
            </dd>
          </dl>
        ) : (
          <dl className="docs-mcp-asks">
            <dt>「この PR をレビューして、良ければ LGTM 画像つきで承認して」</dt>
            <dd>
              レビューして問題が無ければ <code>get_lgtm_image</code> で1枚取り、承認のコメントの最後に貼ります。
            </dd>
            <dt>「猫の LGTM 画像で承認して」</dt>
            <dd>
              <code>get_lgtm_image</code> を <code>query: "猫"</code> で呼びます。合うものが無ければ、おまかせの1枚にします（<code>caption</code> を付けたときは、その文字の中から選びます）。
            </dd>
            <dt>「ラッコの画像をいくつか見せて」</dt>
            <dd>
              <code>search_lgtm_images</code> で候補を出し、選んだ1枚の Markdown を使います。
            </dd>
          </dl>
        )}
        <p>
          {en
            ? "Add this line to your repository’s CLAUDE.md or AGENTS.md, and every approval gets an image without asking."
            : "リポジトリの CLAUDE.md や AGENTS.md に次の1行を足すと、頼まなくても承認のたびに画像が付きます。"}
        </p>
        <CodeBlock label={en ? "CLAUDE.md or AGENTS.md" : "CLAUDE.md・AGENTS.md"} code={MEMO[lang]} />
      </DocsSection>

      <DocsSection id="tools" title={en ? "Tools" : "ツール"}>
        {en ? (
          <p>
            Both tools pick from the same public images as the <Link href="/en">gallery</Link> and return Markdown in the form <code>[![LGTM](image)](detail page)</code>. Words
            are matched the same way as <Link href={localePath(lang, "/docs/api#list")}>q in the API</Link>. Unknown arguments return a tool error (isError) with the
            reason. Leave out optional arguments or pass null.
          </p>
        ) : (
          <p>
            どちらも<Link href="/">ギャラリー</Link>と同じ公開中の画像から選び、<code>[![LGTM](画像)](詳細ページ)</code> の Markdown を返します。言葉の扱いは{" "}
            <Link href="/docs/api#list">API の q</Link> と同じです。どちらのツールも、知らない引数を渡すとツールの失敗（isError）として理由を返します。省略する引数は、渡さないか null にします。
          </p>
        )}
        <h3 className="docs-mcp-client">
          <code>get_lgtm_image</code>
        </h3>
        <p>{en ? "Returns one random image. Use it to add an image to an approval comment." : "おまかせで1枚返します。承認のコメントに添えるときに使います。"}</p>
        <DocsTable head={en ? ["Argument", "Description"] : ["引数", "内容"]}>
          <DocsRow name="query">
            {en ? (
              <>
                Optional. Filters by words (up to 60 characters). Matches the photo title, author, uploader, or caption. To filter by caption, use <code>caption</code>.
                Common Japanese words such as 猫 (cat) and 海 (sea) are also searched in English
              </>
            ) : (
              <>
                省略可。言葉で絞り込みます（60文字まで）。写真の名前・作者・投稿者・焼き込んだ文字に当たるものから選びます。文字で選ぶときは <code>caption</code> を使います。「猫」「海」など、よく使う日本語は英語にも広げて探します
              </>
            )}
          </DocsRow>
          <DocsRow name="caption">
            {en ? "Optional. Filters by the caption on the image: " : "省略可。焼き込んだ文字で絞り込みます。"}
            <code>lgtm</code>
            {en ? " (LGTM, LGTM!, LGTM!!), " : "（LGTM・LGTM!・LGTM!!）・"}
            <code>ship-it</code>
            {en ? ", " : "・"}
            <code>approved</code>
          </DocsRow>
        </DocsTable>
        <h3 className="docs-mcp-client">
          <code>search_lgtm_images</code>
        </h3>
        <p>
          {en
            ? "Returns up to 10 random images that match the words. Use it when you want to choose from a few candidates."
            : "言葉に合う画像をランダムに最大10枚返します。いくつかの候補から選びたいときに使います。"}
        </p>
        <DocsTable head={en ? ["Argument", "Description"] : ["引数", "内容"]}>
          <DocsRow name="query">{en ? "Required. Words (up to 60 characters)" : "必須。言葉（60文字まで）"}</DocsRow>
          <DocsRow name="caption">{en ? "Optional. Same as get_lgtm_image" : "省略可。get_lgtm_image と同じ"}</DocsRow>
          <DocsRow name="limit">{en ? "Optional. 1 to 10 (default 5)" : "省略可。1〜10（既定 5）"}</DocsRow>
        </DocsTable>
        <h3 className="docs-mcp-client">{en ? "What the tools return" : "返す形"}</h3>
        {en ? (
          <p>
            Besides the text, both tools return <code>structuredContent.images</code>. Each image has <code>id</code>, <code>caption</code>, <code>markdown</code>,{" "}
            <code>imageUrl</code>, <code>pageUrl</code>, <code>title</code>, <code>credit</code>, <code>creditText</code>, and <code>uploader</code>. <code>credit</code> has
            the same shape as in the <Link href={localePath(lang, "/docs/api#image")}>API</Link> (<code>{"{ title, creator, creatorUrl, sourceUrl, license, licenseUrl }"}</code>,
            or null for uploads). <code>creditText</code> is a one-line “author, license” string.
          </p>
        ) : (
          <p>
            どちらのツールも、文のほかに <code>structuredContent.images</code> を返します。1 枚ごとに <code>id</code>・<code>caption</code>・<code>markdown</code>・
            <code>imageUrl</code>・<code>pageUrl</code>・<code>title</code>・<code>credit</code>・<code>creditText</code>・<code>uploader</code> があります。<code>credit</code> は{" "}
            <Link href="/docs/api#image">API</Link> と同じ形（<code>{"{ title, creator, creatorUrl, sourceUrl, license, licenseUrl }"}</code>、投稿の画像は null）です。
            <code>creditText</code> は 1 行で出すときの「作者, ライセンス」です。
          </p>
        )}
      </DocsSection>

      <DocsSection id="prompt" title={en ? "Prompt" : "プロンプト"}>
        {en ? (
          <p>
            The server provides the <code>approve_with_lgtm</code> prompt. In Claude Code, type <code>/mcp__{NAME}__approve_with_lgtm</code> to go from review to approval
            in fixed steps. You can add a PR number or URL after it. If the review finds problems, the prompt tells the agent to leave a comment instead of approving.
          </p>
        ) : (
          <p>
            <code>approve_with_lgtm</code> を用意しています。Claude Code では <code>/mcp__{NAME}__approve_with_lgtm</code>{" "}
            と打つと、レビューから承認までを決まった手順で進めます。PR の番号や URL を続けて書けます。問題が見つかったときは承認せず、コメントを残すよう指示しています。
          </p>
        )}
      </DocsSection>

      <DocsSection id="faq" title={en ? "FAQ" : "よくある質問"}>
        {/* O24: 質問を見出し（h3）にして、見出しの一覧からも飛べるように */}
        {en ? (
          <div className="docs-mcp-faq">
            <h3>Does it cost anything?</h3>
            <p>
              No. Each IP address can make up to 120 calls a minute, shared with reads from the <Link href={localePath(lang, "/docs/api#rules")}>API</Link>. Beyond
              that, it returns HTTP 429 and a JSON-RPC error (code -32000).
            </p>
            <h3>Do newly published images show up right away?</h3>
            <p>
              It takes a few minutes. The MCP server keeps the list of public images for about 5 minutes, so images just added to or removed from the gallery may lag
              a little.
            </p>
            <h3>What gets recorded?</h3>
            <p>
              Search words are not stored. The server never receives the contents of your PRs or repositories, and it never writes anything. The approval comment is
              written by your AI agent.
            </p>
            <h3>Can I edit the Markdown?</h3>
            <p>
              Please use it as is. The link from the image to its detail page is how the credit for CC BY photos is shown. The rules are the same as in the{" "}
              <Link href={localePath(lang, "/docs/api#rules")}>API docs</Link>.
            </p>
            <h3>Why does opening the URL in a browser bring me to this page?</h3>
            <p>
              That is expected: MCP clients call it with POST. If your client can’t connect, check that the URL ends with <code>/mcp</code>.
            </p>
            <h3>Where can I check that it’s working?</h3>
            <p>
              The <a href="https://glama.ai/mcp/connectors/io.github.j19015/lgtmkit" rel="noopener">Glama listing</a> shows a score for the tool descriptions and
              uptime over the last 24 hours. It is also listed in the official MCP Registry as <code>io.github.j19015/lgtmkit</code>.
            </p>
            <h3>Which MCP versions are supported?</h3>
            <p>2026-07-28, and 2025-03-26 through 2025-11-25. The server is stateless, so it uses no sessions and no long-lived SSE connections.</p>
          </div>
        ) : (
          <div className="docs-mcp-faq">
            <h3>お金はかかりますか</h3>
            <p>
              かかりません。呼べるのは1つの IP あたり、<Link href="/docs/api#rules">API</Link>
              の読み取りと合わせて1分に120回までです。超えると HTTP の 429 と、JSON-RPC のエラー（code -32000）を返します。
            </p>
            <h3>新しく公開した画像は、すぐ出ますか</h3>
            <p>
              数分かかります。MCP は公開中の画像の一覧を 5 分ほど覚えておくので、ギャラリーに出た画像や外した画像が反映されるまで、少しずれることがあります。
            </p>
            <h3>何が記録されますか</h3>
            <p>検索の言葉は保存しません。サーバーは PR やリポジトリの中身を受け取らず、書き込みもしません。承認のコメントを書くのは、使っている AI です。</p>
            <h3>Markdown を書き換えてもいいですか</h3>
            <p>
              そのまま使ってください。画像から詳細ページへのリンクが、CC BY の写真のクレジット表示になっています。決まりは <Link href="/docs/api#rules">API の説明</Link>と同じです。
            </p>
            <h3>ブラウザで URL を開くと、このページに移るのはなぜですか</h3>
            <p>
              MCP のクライアントは POST で呼ぶので、正しく動いています。クライアントから使えないときは、URL の末尾が <code>/mcp</code> になっているか確かめてください。
            </p>
            <h3>動いているか、どこで確かめられますか</h3>
            <p>
              <a href="https://glama.ai/mcp/connectors/io.github.j19015/lgtmkit" rel="noopener">Glama の掲載ページ</a>
              で、ツールの説明の点数と、ここ 24 時間の稼働状況を見られます。公式の MCP Registry にも <code>io.github.j19015/lgtmkit</code> で載っています。
            </p>
            <h3>対応している MCP のバージョンは</h3>
            <p>
              2026-07-28 と、2025-03-26〜2025-11-25 です。状態を持たないサーバーなので、セッションと SSE の常時接続は使いません。
            </p>
          </div>
        )}
        {en ? (
          <DocsNote>
            The code is open on <a href="https://github.com/j19015/lgtmkit/blob/main/src/mcp.ts">GitHub</a>. Report bugs or request features in{" "}
            <a href="https://github.com/j19015/lgtmkit/issues" rel="noopener">
              GitHub Issues
            </a>
            .
          </DocsNote>
        ) : (
          <DocsNote>
            コードは <a href="https://github.com/j19015/lgtmkit/blob/main/src/mcp.ts">GitHub</a> で公開しています。不具合や要望は{" "}
            <a href="https://github.com/j19015/lgtmkit/issues" rel="noopener">GitHub の Issues</a> へどうぞ。
          </DocsNote>
        )}
        <p className="docs-next">
          {en ? "Next: " : "次に読む: "}
          <Link href={localePath(lang, "/docs/api")}>REST API</Link>
          {en ? " · " : "・"}
          <a href="/llms.txt">{en ? "Summary for AI agents (/llms.txt)" : "AI 向けのまとめ（/llms.txt）"}</a>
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
