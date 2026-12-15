import { Link } from "@void/react";
import { CodeBlock, DocsHeader, DocsNote, DocsRow, DocsSection, DocsTable, DocsToc } from "../../components/docs";
import type { Props } from "./mcp.server";
import "./mcp.css";

// MCP サーバー（POST /mcp、src/mcp.ts）の使い方。構成は公開のリモート MCP の説明を参考にしている。
// Svelte（クライアントごとの設定）・Linear（頼み方の例と FAQ）・ClickHouse（頼み方とツールの対応）・
// Context7（エージェントへの頼み方）。経緯は docs/devlog/2026-12-14/mcp-server.md。
// ツールや引数を変えたら、このページと /llms.txt、README の「MCP」もそろえる
const NAME = "lgtm";

const MEMO = "PR を承認するときは、lgtm の get_lgtm_image で画像を取り、返ってきた Markdown をコメントの最後に1行で貼る。";

export default function McpDocs({ mcpUrl, sample }: Props) {
  const claude = `claude mcp add --transport http --scope user ${NAME} ${mcpUrl}`;
  const claudeProject = `claude mcp add --transport http --scope project ${NAME} ${mcpUrl}`;
  const codex = `codex mcp add ${NAME} --url ${mcpUrl}`;
  const cursor = JSON.stringify({ mcpServers: { [NAME]: { url: mcpUrl } } }, null, 2);

  return (
    <>
      <DocsHeader
        eyebrow="MCP サーバー"
        title="MCP"
        lede="Claude Code などの AI エージェントが PR を承認するとき、LGTM 画像を添えられます。サーバーを1つ足すだけで、キーもログインもいりません。"
        facts={[
          { label: "URL", value: <code>{mcpUrl}</code> },
          { label: "方式", value: "Streamable HTTP" },
          { label: "認証", value: "不要" },
          { label: "操作", value: "読み取りのみ" },
        ]}
      />

      <DocsToc
        items={[
          { id: "install", label: "入れ方" },
          { id: "usage", label: "頼み方" },
          { id: "tools", label: "ツール" },
          { id: "prompt", label: "プロンプト" },
          { id: "faq", label: "よくある質問" },
        ]}
      />

      <figure className="docs-mcp-sample" aria-label="承認コメントの見本">
        <div className="docs-mcp-review">
          <p className="docs-mcp-review__head">
            <CheckIcon />
            <span>
              <strong>AI レビュアー</strong>が変更を承認しました
            </span>
          </p>
          <div className="docs-mcp-review__body">
            <p>型の変更と追加したテストを確認しました。境界の値も扱えていて、問題ありません。</p>
            {sample ? (
              <a href={sample.pageUrl}>
                <img src={sample.imageUrl} alt={`${sample.caption}（詳細ページとクレジットを開く）`} width={sample.width} height={sample.height} />
              </a>
            ) : null}
          </div>
        </div>
        <figcaption>画像は AI がおまかせで選びます。押すと詳細ページ（写真のクレジット）に移ります。</figcaption>
      </figure>

      <DocsSection id="install" title="入れ方">
        <p>
          使っているクライアントに、URL <code>{mcpUrl}</code> を MCP サーバーとして足します。名前は何でも構いませんが、このページでは <code>{NAME}</code>{" "}
          にしています。
        </p>

        <h3 className="docs-mcp-client">Claude Code</h3>
        <CodeBlock label="ターミナル（Claude Code）" code={claude} />
        <p>
          <code>--scope user</code> でどのリポジトリでも使えます。チームで使うなら、リポジトリで <code>--scope project</code> を付けて実行し、できた{" "}
          <code>.mcp.json</code> をコミットします。
        </p>
        <CodeBlock label="チームで使う" code={claudeProject} />

        <h3 className="docs-mcp-client">Claude（デスクトップ・Web）</h3>
        <ol className="docs-mcp-steps">
          <li>設定の「コネクタ」を開き、「カスタムコネクタを追加」を押します。</li>
          <li>
            名前に <code>{NAME}</code>、URL に <code>{mcpUrl}</code> を入れて追加します。
          </li>
        </ol>

        <h3 className="docs-mcp-client">Codex CLI</h3>
        <CodeBlock label="ターミナル（Codex CLI）" code={codex} />

        <h3 className="docs-mcp-client">Cursor</h3>
        <p>
          コマンドパレットの「View: Open MCP Settings」から「Add custom MCP」を開き、<code>mcpServers</code> に足します。
        </p>
        <CodeBlock label="mcp.json" code={cursor} />

        <h3 className="docs-mcp-client">VS Code</h3>
        <ol className="docs-mcp-steps">
          <li>コマンドパレットで「MCP: Add Server...」を選び、HTTP を選びます。</li>
          <li>
            URL に <code>{mcpUrl}</code>、名前に <code>{NAME}</code> を入れます。
          </li>
        </ol>

        <h3 className="docs-mcp-client">そのほか</h3>
        <p>Streamable HTTP のリモート MCP を足せるクライアントなら、同じ URL で使えます。書き方はクライアントの説明を見てください。</p>
      </DocsSection>

      <DocsSection id="usage" title="頼み方">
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
        <p>リポジトリの CLAUDE.md や AGENTS.md に次の1行を足すと、頼まなくても承認のたびに画像が付きます。</p>
        <CodeBlock label="CLAUDE.md・AGENTS.md" code={MEMO} />
      </DocsSection>

      <DocsSection id="tools" title="ツール">
        <p>
          どちらも<Link href="/">ギャラリー</Link>と同じ公開中の画像から選び、<code>[![LGTM](画像)](詳細ページ)</code> の Markdown を返します。言葉の扱いは{" "}
          <Link href="/docs/api#list">API の q</Link> と同じです。どちらのツールも、知らない引数を渡すとツールの失敗（isError）として理由を返します。省略する引数は、渡さないか null にします。
        </p>
        <h3 className="docs-mcp-client">
          <code>get_lgtm_image</code>
        </h3>
        <p>おまかせで1枚返します。承認のコメントに添えるときに使います。</p>
        <DocsTable head={["引数", "内容"]}>
          <DocsRow name="query">
            省略可。言葉で絞り込みます（60文字まで）。写真の名前・作者・投稿者・焼き込んだ文字に当たるものから選びます。文字で選ぶときは <code>caption</code> を使います。「猫」「海」など、よく使う日本語は英語にも広げて探します
          </DocsRow>
          <DocsRow name="caption">
            省略可。焼き込んだ文字で絞り込みます。<code>lgtm</code>（LGTM・LGTM!・LGTM!!）・<code>ship-it</code>・<code>approved</code>
          </DocsRow>
        </DocsTable>
        <h3 className="docs-mcp-client">
          <code>search_lgtm_images</code>
        </h3>
        <p>言葉に合う画像をランダムに最大10枚返します。いくつかの候補から選びたいときに使います。</p>
        <DocsTable head={["引数", "内容"]}>
          <DocsRow name="query">必須。言葉（60文字まで）</DocsRow>
          <DocsRow name="caption">省略可。get_lgtm_image と同じ</DocsRow>
          <DocsRow name="limit">省略可。1〜10（既定 5）</DocsRow>
        </DocsTable>
      </DocsSection>

      <DocsSection id="prompt" title="プロンプト">
        <p>
          <code>approve_with_lgtm</code> を用意しています。Claude Code では <code>/mcp__{NAME}__approve_with_lgtm</code>{" "}
          と打つと、レビューから承認までを決まった手順で進めます。PR の番号や URL を続けて書けます。問題が見つかったときは承認せず、コメントを残すよう指示しています。
        </p>
      </DocsSection>

      <DocsSection id="faq" title="よくある質問">
        {/* O24: 質問を見出し（h3）にして、見出しの一覧からも飛べるように */}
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
        <DocsNote>
          コードは <a href="https://github.com/j19015/lgtmkit/blob/main/src/mcp.ts">GitHub</a> で公開しています。不具合や要望は{" "}
          <a href="https://github.com/j19015/lgtmkit/issues" rel="noopener">GitHub の Issues</a> へどうぞ。
        </DocsNote>
        <p className="docs-next">
          次に読む: <Link href="/docs/api">REST API</Link>・<a href="/llms.txt">AI 向けのまとめ（/llms.txt）</a>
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
