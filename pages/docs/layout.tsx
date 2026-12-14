import { Link } from "@void/react";
import type { ReactNode } from "react";
import { DOCS_NAV } from "../../components/docs";
import "./docs.css";

// /docs 以下の共通の枠。左に開発者向けのページの一覧、右に本文（スマホでは一覧を上に横並び）
export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="docs">
      <nav className="docs-nav" aria-label="開発者向けのページ">
        <p className="docs-nav__title">Developers</p>
        <ul>
          {DOCS_NAV.map((item) => (
            <li key={item.href}>
              <Link href={item.href}>{item.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
      <article className="docs-body">{children}</article>
    </div>
  );
}
