// 開発者向けドキュメント（/docs 以下）の共通の部品。API（/docs/api）と MCP（/docs/mcp）で同じものを使う。
// 見た目は pages/docs/docs.css（クラスは docs- 接頭辞）。構成は Unsplash・GIPHY などの公開 API の説明を参考にしている
import type { Link } from "@void/react";
import type { ComponentProps, ReactNode } from "react";
import { CopyButton } from "./CopyButton";

// 左のナビに並べるページ。ページを足したら、ここに1行足す（/docs の一覧にも出る）
export const DOCS_NAV: { href: ComponentProps<typeof Link>["href"]; label: string; summary: string }[] = [
  { href: "/docs", label: "概要", summary: "lgtmkit を自分の道具から使う方法の一覧です。" },
  {
    href: "/docs/api",
    label: "API",
    summary: "画像の一覧・検索・おまかせの1枚を JSON で返します。キーもログインもいりません。",
  },
  {
    href: "/docs/mcp",
    label: "MCP",
    summary: "Claude Code などの AI が PR を承認するとき、LGTM 画像を添えられます。",
  },
];

// ページの頭。小さな見出し、題、ひとこと、要点の表
export function DocsHeader({
  eyebrow,
  title,
  lede,
  facts,
}: {
  eyebrow?: string;
  title: string;
  lede: ReactNode;
  facts?: { label: string; value: ReactNode }[];
}) {
  return (
    <header className="docs-head">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h1 className="page-title">{title}</h1>
      <p className="lede">{lede}</p>
      {facts && (
        <dl className="docs-facts">
          {facts.map((f) => (
            <div key={f.label}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </header>
  );
}

// ページの中の目次。items の id は DocsSection の id と合わせる
export function DocsToc({ items }: { items: { id: string; label: string }[] }) {
  return (
    <nav className="docs-toc" aria-label="このページの目次">
      {items.map((i) => (
        <a key={i.id} href={`#${i.id}`}>
          {i.label}
        </a>
      ))}
    </nav>
  );
}

export function DocsSection({ id, title, children }: { id: string; title: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="docs-section">
      <h2>
        {title}
        <HeadingAnchor id={id} />
      </h2>
      {children}
    </section>
  );
}

// O22: 見出しへのリンク（#random などを共有しやすく）。見た目は控えめな「#」。
// マウスで URL を取るための飾りなので、読み上げと Tab からは外す（見出しの名前を長くしない。目次が同じ役をする）
function HeadingAnchor({ id }: { id: string }) {
  return (
    <a className="docs-anchor" href={`#${id}`} aria-hidden="true" tabIndex={-1}>
      #
    </a>
  );
}

// API の1本。見出しに GET / POST の札とパスを出す
export function DocsEndpoint({
  id,
  method,
  path,
  summary,
  children,
}: {
  id: string;
  method: "GET" | "POST";
  path: string;
  summary: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section id={id} className="docs-section">
      <h2 className="docs-endpoint">
        <MethodBadge method={method} />
        <code>{path}</code>
        <HeadingAnchor id={id} />
      </h2>
      <p className="docs-summary">{summary}</p>
      {children}
    </section>
  );
}

export function MethodBadge({ method }: { method: "GET" | "POST" }) {
  return <span className={`docs-method docs-method--${method.toLowerCase()}`}>{method}</span>;
}

// 名前と説明の表（クエリ、フィールド、エラーなど）
export function DocsTable({ head, children }: { head?: [string, string]; children: ReactNode }) {
  return (
    <table className="docs-table">
      {head && (
        <thead>
          <tr>
            <th scope="col">{head[0]}</th>
            <th scope="col">{head[1]}</th>
          </tr>
        </thead>
      )}
      <tbody>{children}</tbody>
    </table>
  );
}

export function DocsRow({ name, children }: { name: ReactNode; children: ReactNode }) {
  return (
    <tr>
      <th scope="row">{typeof name === "string" ? <code>{name}</code> : name}</th>
      <td>{children}</td>
    </tr>
  );
}

// コード例。label は上に出す小さな名前。右上にコピーボタンを出す（応答の例も、試すときに写せるようにどれも出す）
export function CodeBlock({ label, code }: { label: string; code: string }) {
  return (
    <figure className="docs-code">
      <figcaption>
        <span>{label}</span>
        <CopyButton text={code} label={`「${label}」のコードをコピー`} />
      </figcaption>
      <pre>
        <code>{code}</code>
      </pre>
    </figure>
  );
}

// 補足の一文。決まりや注意を、本文から少し離して置く
export function DocsNote({ children }: { children: ReactNode }) {
  return <p className="docs-note">{children}</p>;
}
