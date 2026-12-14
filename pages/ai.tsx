import { Link } from "@void/react";
import { copyText, toast } from "../components/clipboard";
import type { Props } from "./ai.server";
import "./ai.css";

const SERVER_NAME = "lgtm";

export default function Ai({ mcpUrl, sample }: Props) {
  const claude = `claude mcp add --transport http --scope user ${SERVER_NAME} ${mcpUrl}`;
  const codex = `codex mcp add ${SERVER_NAME} --url ${mcpUrl}`;
  const json = JSON.stringify({ mcpServers: { [SERVER_NAME]: { type: "http", url: mcpUrl } } }, null, 2);
  const memo = "PR を承認するときは、lgtm の get_lgtm_image で画像を取り、返ってきた Markdown をコメントの最後に1行で貼る。";

  return (
    <article className="agent">
      <header className="agent__head">
        <p className="eyebrow">MCP サーバー</p>
        <h1 className="page-title">AI の承認にも、LGTM を。</h1>
        <p className="lede">
          Claude Code などの AI エージェントに PR をレビューしてもらうとき、承認のコメントに LGTM 画像を添えられます。
          MCP サーバーを1つ足すだけで、ログインもキーもいりません。
        </p>
      </header>

      <figure className="agent__sample" aria-label="承認コメントの見本">
        <div className="agent-review">
          <p className="agent-review__head">
            <CheckIcon />
            <span>
              <strong>AI レビュアー</strong>が変更を承認しました
            </span>
          </p>
          <div className="agent-review__body">
            <p>型の変更と追加したテストを確認しました。境界の値も扱えていて、問題ありません。</p>
            {sample ? (
              <a href={sample.pageUrl}>
                <img src={sample.imageUrl} alt={sample.caption} width={sample.width} height={sample.height} />
              </a>
            ) : null}
          </div>
        </div>
        <figcaption>画像は AI がおまかせで選びます。押すと詳細ページ（写真のクレジット）に移ります。</figcaption>
      </figure>

      <section className="agent__section" id="install">
        <h2>入れ方</h2>
        <div className="agent__clients">
          <Client name="Claude Code" note="--scope user を付けると、どのリポジトリでも使えます。">
            <Command text={claude} />
          </Client>
          <Client name="Codex CLI">
            <Command text={codex} />
          </Client>
          <Client name="そのほか" note="Streamable HTTP の URL を指定できるクライアントなら使えます。設定ファイルの書き方はクライアントごとに少し違います。">
            <Command text={json} multiline />
          </Client>
        </div>
        <p className="agent__url">
          URL: <code>{mcpUrl}</code>
        </p>
      </section>

      <section className="agent__section">
        <h2>使い方</h2>
        <ol className="agent__steps">
          <li>
            <h3>頼むとき</h3>
            <p>「この PR をレビューして、良ければ LGTM 画像つきで承認して」と頼むと、AI が画像を取って承認のコメントに貼ります。</p>
          </li>
          <li>
            <h3>決まった手順で</h3>
            <p>
              Claude Code では <code>/mcp__{SERVER_NAME}__approve_with_lgtm</code> でレビューから承認までを頼めます。PR の番号や URL を続けて書けます。
            </p>
          </li>
          <li>
            <h3>いつも添える</h3>
            <p>リポジトリの CLAUDE.md や AGENTS.md に次の1行を足すと、頼まなくても承認のたびに画像が付きます。</p>
            <Command text={memo} wrap />
          </li>
        </ol>
      </section>

      <section className="agent__section">
        <h2>ツール</h2>
        <table className="agent__tools">
          <tbody>
            <tr>
              <th scope="row">
                <code>get_lgtm_image</code>
              </th>
              <td>おまかせで1枚。英語のキーワード（cat、dog など）や文字（LGTM!、SHIP IT など）で絞り込めます。合うものが無いときは、おまかせの1枚を返します。</td>
            </tr>
            <tr>
              <th scope="row">
                <code>search_lgtm_images</code>
              </th>
              <td>キーワードで最大10枚の候補を返します。AI が文脈に合う1枚を選びます。</td>
            </tr>
          </tbody>
        </table>
        <p className="agent__note">
          どちらも <Link href="/">ギャラリー</Link>と同じ公開中の画像から選び、<code>[![LGTM](画像)](詳細ページ)</code> の Markdown を返します。
        </p>
      </section>

      <section className="agent__section">
        <h2>扱うデータ</h2>
        <ul className="agent__list">
          <li>読み取りだけのサーバーです。画像を作ったり、PR に書き込んだりはしません。承認のコメントを書くのは、使っている AI です。</li>
          <li>受け取るのは、絞り込みのキーワードと文字だけです。検索の言葉や使った人の情報は保存しません。</li>
          <li>
            コードは <a href="https://github.com/j19015/lgtm-generator/blob/main/src/mcp.ts">GitHub</a> で公開しています。
          </li>
        </ul>
      </section>
    </article>
  );
}

function Client({ name, note, children }: { name: string; note?: string; children: React.ReactNode }) {
  return (
    <div className="agent__client">
      <h3>{name}</h3>
      {children}
      {note ? <p className="agent__client-note">{note}</p> : null}
    </div>
  );
}

function Command({ text, multiline, wrap }: { text: string; multiline?: boolean; wrap?: boolean }) {
  return (
    <div className={["agent-cmd", multiline && "agent-cmd--block", wrap && "agent-cmd--wrap"].filter(Boolean).join(" ")}>
      <pre>
        <code>{text}</code>
      </pre>
      <button
        type="button"
        className="btn btn--small"
        onClick={async () => {
          toast((await copyText(text)) ? "コピーしました" : "コピーできませんでした", "ok");
        }}
      >
        コピー
      </button>
    </div>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
      <path d="M3 8.4l3.2 3.1L13 4.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
