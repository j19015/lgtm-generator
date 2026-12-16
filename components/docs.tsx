// 開発者向けドキュメント（/docs 以下）の共通の部品。API（/docs/api）と MCP（/docs/mcp）で同じものを使う。
// 見た目は pages/docs/docs.css（クラスは docs- 接頭辞）。構成は Unsplash・GIPHY などの公開 API の説明を参考にしている
import type { Link } from "@void/react";
import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from "react";
import { CopyButton } from "./CopyButton";
import { type Lang, useT } from "./i18n";

// 左のナビに並べるページ。ページを足したら、ここに1行足す（/docs の一覧にも出る）。
// 英語の文言も並べて書く（英語のページは /en/docs 以下。src/locale.ts の EN_PAGES にも足す）
export const DOCS_NAV: { href: ComponentProps<typeof Link>["href"]; label: Record<Lang, string>; summary: Record<Lang, string> }[] = [
  {
    href: "/docs",
    label: { ja: "概要", en: "Overview" },
    summary: { ja: "lgtmkit を自分の道具から使う方法の一覧です。", en: "Ways to use lgtmkit from your own tools." },
  },
  {
    href: "/docs/api",
    label: { ja: "API", en: "API" },
    summary: {
      ja: "画像の一覧・検索・おまかせの1枚を JSON で返します。キーもログインもいりません。",
      en: "List, search, or get a random image as JSON. No API key or sign-in needed.",
    },
  },
  {
    href: "/docs/mcp",
    label: { ja: "MCP", en: "MCP" },
    summary: {
      ja: "Claude Code などの AI が PR を承認するとき、LGTM 画像を添えられます。",
      en: "Let AI agents such as Claude Code attach an LGTM image when they approve a PR.",
    },
  },
  {
    href: "/docs/github-action",
    label: { ja: "GitHub Action", en: "GitHub Action" },
    summary: {
      ja: "PR が Approve されたら、LGTM 画像を1枚コメントします。チームの全員の Approve に画像が付きます。",
      en: "Comments one LGTM image when a PR is approved, for every approval on your team.",
    },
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
// O21: 長いページでも目次が付いてくるよう、デスクトップでは画面の上に留める。いま読んでいる節に印を付ける
export function DocsToc({ items }: { items: { id: string; label: string }[] }) {
  const t = useT();
  const [current, setCurrent] = useState<string | null>(null);
  const ref = useRef<HTMLElement>(null);
  // 目次の高さ（折り返すと変わる）を、節へ飛んだときの上の余白に使う。見出しが目次の下に隠れないように
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--docs-toc-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // items は毎回新しい配列で渡されるので、ID の並びで見張り直すかを決める
  const ids = items.map((i) => i.id).join(" ");
  useEffect(() => {
    const sections = ids.split(" ").map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    // 見出しが画面の上（目次の下あたり）を過ぎた最後の節を「いま」とする
    let frame = 0;
    const update = () => {
      frame = 0;
      let now: string | null = null;
      const line = (ref.current?.offsetHeight ?? 0) + 40;
      for (const s of sections) if (s.getBoundingClientRect().top <= line) now = s.id;
      // 一番下まで来たら、上まで届かない最後の節を「いま」とする
      if (sections.length && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) now = sections[sections.length - 1].id;
      setCurrent(now);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [ids]);
  return (
    <nav ref={ref} className="docs-toc" aria-label={t("このページの目次", "On this page")}>
      {items.map((i) => (
        <a key={i.id} href={`#${i.id}`} aria-current={current === i.id ? "location" : undefined}>
          {i.label}
        </a>
      ))}
    </nav>
  );
}

export function DocsSection({ id, title, children }: { id: string; title: ReactNode; children: ReactNode }) {
  const t = useT();
  return (
    <section id={id} className="docs-section">
      <div className="docs-heading">
        <h2>{title}</h2>
        <HeadingAnchor id={id} label={typeof title === "string" ? t(`「${title}」へのリンク`, `Link to “${title}”`) : t("この節へのリンク", "Link to this section")} />
      </div>
      {children}
    </section>
  );
}

// O22: 見出しへのリンク（#random などを共有しやすく）。見た目は控えめな「#」。
// キーボードと読み上げからも節の URL を取れるよう、ふつうのリンクにする（第2期 A21）。
// 見出しの名前が長くならないよう、h2 の中ではなく横に置く（GitHub の見出しと同じ）
function HeadingAnchor({ id, label }: { id: string; label: string }) {
  return (
    <a className="docs-anchor" href={`#${id}`} aria-label={label}>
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
  const t = useT();
  return (
    <section id={id} className="docs-section">
      <div className="docs-heading docs-heading--endpoint">
        <h2 className="docs-endpoint">
          <MethodBadge method={method} />
          <code>{path}</code>
        </h2>
        <HeadingAnchor id={id} label={t(`${method} ${path} へのリンク`, `Link to ${method} ${path}`)} />
      </div>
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
  const t = useT();
  return (
    <figure className="docs-code">
      <figcaption>
        <span>{label}</span>
        <CopyButton text={code} label={t(`「${label}」のコードをコピー`, `Copy the code: ${label}`)} />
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
