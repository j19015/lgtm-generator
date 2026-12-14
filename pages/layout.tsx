import { Link } from "@void/react";
import type { ReactNode } from "react";
import { Toaster } from "../components/Toast";
import "./style.css";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="shell">
      <header className="masthead">
        <Link href="/" className="wordmark" aria-label="LGTM ホーム">
          <span className="wordmark__mark">LGTM</span>
          <span className="wordmark__sub">images for code review</span>
        </Link>
        <nav className="nav" aria-label="メイン">
          <Link href="/">ギャラリー</Link>
          <Link href="/create">つくる</Link>
          <Link href="/about">使い方</Link>
        </nav>
      </header>
      <main className="main">{children}</main>
      <footer className="colophon">
        <p>
          写真は <a href="https://commons.wikimedia.org/" rel="noopener">Wikimedia Commons</a> の CC0・CC BY・パブリックドメインの作品を使い、文字を加えています。
          クレジットは各画像の詳細ページにあります。
        </p>
        <p className="colophon__links">
          <Link href="/about">使い方と規約</Link>
          <a href="https://github.com/j19015/lgtm-generator" rel="noopener">GitHub</a>
        </p>
      </footer>
      <Toaster />
    </div>
  );
}
