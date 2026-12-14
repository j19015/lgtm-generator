import { Link } from "@void/react";
import type { ReactNode } from "react";
import { DOCS_NAV } from "../../components/docs";
import "./docs.css";

// /docs 以下の共通の枠。左に開発者向けのページの一覧、右に本文（スマホでは一覧を上に横並び）
export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="docs">
      <nav className="docs-nav" aria-label="API・MCP のページ">
        <p className="docs-nav__title">API・MCP</p>
        <ul>
          {DOCS_NAV.map((item) => (
            <li key={item.href}>
              <Link href={item.href}>{item.label}</Link>
            </li>
          ))}
          {/* O25: 概要のカードにある拡張も、横の一覧から行けるように */}
          <li className="docs-nav__other">
            <Link href="/extension">Chrome 拡張</Link>
          </li>
        </ul>
      </nav>
      <article className="docs-body">{children}</article>
    </div>
  );
}
