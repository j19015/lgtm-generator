import { Link } from "@void/react";
import type { ReactNode } from "react";
import { DOCS_NAV } from "../../components/docs";
import { localePath, useLang } from "../../components/i18n";
import "./docs.css";

// /docs 以下の共通の枠。左に開発者向けのページの一覧、右に本文（スマホでは一覧を上に横並び）。
// 英語のページ（/en/docs 以下、pages/en/docs/layout.tsx）も同じ枠を使う
export default function DocsLayout({ children }: { children: ReactNode }) {
  const lang = useLang();
  return (
    <div className="docs">
      <nav className="docs-nav" aria-label={lang === "en" ? "API and MCP pages" : "API・MCP のページ"}>
        <div className="docs-nav__head">
          <p className="docs-nav__title">{lang === "en" ? "API & MCP" : "API・MCP"}</p>
        </div>
        <ul>
          {DOCS_NAV.map((item) => (
            <li key={item.href}>
              <Link href={localePath(lang, item.href)}>{item.label[lang]}</Link>
            </li>
          ))}
          {/* O25: 概要のカードにある拡張も、横の一覧から行けるように */}
          <li className="docs-nav__other">
            <Link href={localePath(lang, "/extension")}>{lang === "en" ? "Chrome extension" : "Chrome 拡張"}</Link>
          </li>
        </ul>
      </nav>
      <article className="docs-body">{children}</article>
    </div>
  );
}
