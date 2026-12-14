import { Link, useLinkStatus, useShared } from "@void/react";
import { signInWithGitHub } from "../components/auth";
import { type ReactNode, useEffect, useRef } from "react";
import { ThemeSwitch } from "../components/ThemeSwitch";
import "../components/skip-link.css";
import { Toaster } from "../components/Toast";
import "./style.css";
import "./transitions.css";
import "./polish.css";

export default function Layout({ children }: { children: ReactNode }) {
  const { viewer, sponsorsUrl } = useShared();
  // 「作る」は写真から作る画面と投稿の画面の両方を受け持つ
  const onCreate = useLinkStatus("/create").current;
  const onUpload = useLinkStatus("/upload").current;
  // 「API・MCP」は /docs 以下のどのページでも選ばれた見た目にする
  const onDocs = useLinkStatus("/docs", { activeMatch: "prefix" }).active;
  // 画像の詳細（/p/…）はギャラリーの中の 1 枚なので、「ギャラリー」を選ばれた見た目にする
  const onHome = useLinkStatus("/").current;
  // /p だけのページは無いので型付きのルートに無い。比べるのは文字列だけなので型を合わせる
  const onDetail = useLinkStatus("/p" as "/", { activeMatch: "prefix" }).active;
  const onGallery = onHome || onDetail;
  // 狭い画面でメニューが横にはみ出すとき、いまのページの項目が見える所までずらす。
  // ページ全体は動かさないよう、scrollIntoView ではなくメニューの横の位置だけを変える
  const navRef = useRef<HTMLElement>(null);
  // 別のページへ移ったら、本文の頭へフォーカスを移す（押したリンクに残ったままだと、読み上げで新しいページに気づけない）。
  // 同じページの中の並べ替えや絞り込み（パスが同じ）では動かさない
  // 戻る・進むのときと、ページが自分で入力欄などにフォーカスしたとき（/create の検索欄）は動かさない
  const lastPath = useRef<string | null>(null);
  // React が動いた。ページの頭の「動く前のコピー」（src/early-copy.ts）はここから何もしない
  useEffect(() => {
    (window as Window & { __lgtmReady?: boolean }).__lgtmReady = true;
  }, []);
  const popped = useRef(false);
  useEffect(() => {
    const onPop = () => {
      popped.current = true;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  useEffect(() => {
    const path = location.pathname;
    const moved = lastPath.current !== null && lastPath.current !== path;
    lastPath.current = path;
    const wasPop = popped.current;
    popped.current = false;
    if (!moved || wasPop) return;
    const main = document.getElementById("main");
    const active = document.activeElement;
    if (main && active && active !== document.body && main.contains(active)) return;
    main?.focus({ preventScroll: true });
  });
  const onExtension = useLinkStatus("/extension").current;
  const onAbout = useLinkStatus("/about").current;
  const here = [onGallery, onCreate || onUpload, onExtension, onDocs, onAbout].join();
  useEffect(() => {
    const nav = navRef.current;
    const cur = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !cur || nav.scrollWidth <= nav.clientWidth) return;
    const box = nav.getBoundingClientRect();
    const item = cur.getBoundingClientRect();
    // 右端の薄く消える 28px にかからない所まで
    if (item.right > box.right - 28) nav.scrollLeft += item.right - (box.right - 28);
    else if (item.left < box.left) nav.scrollLeft -= box.left - item.left;
  }, [here]);
  return (
    <div className="shell">
      {/* キーボードで操作する人が、ヘッダーのリンクを飛ばして本文へ行けるように（フォーカスしたときだけ見える） */}
      <a className="skip-link" href="#main">
        本文へ移動
      </a>
      <header className="masthead">
        <Link href="/" className="wordmark" aria-label="lgtmkit トップ">
          <span className="wordmark__mark">LGTM</span>
          {/* サービスの名前。アドレス（lgtmkit.com）と画面の名前をそろえる */}
          <span className="wordmark__sub">lgtmkit</span>
        </Link>
        <nav ref={navRef} className="nav" aria-label="メイン">
          <Link href="/" aria-current={onGallery ? "page" : undefined}>
            ギャラリー
          </Link>
          <Link href="/create" aria-current={onCreate || onUpload ? "page" : undefined}>
            作る
          </Link>
          <Link href="/extension">Chrome 拡張</Link>
          {/* MCP（AI のレビュー）と API の入口。「開発者向け」だと何があるか分からないので、中身の名前で出す */}
          <Link href="/docs" aria-current={onDocs ? "page" : undefined}>
            API・MCP
          </Link>
          <Link href="/about">使い方</Link>
          {viewer?.isAdmin && (
            <Link href="/admin" aria-label={viewer.reviewCount ? `審査（${viewer.reviewCount}件）` : undefined}>
              審査
              {viewer.reviewCount ? <span className="nav__count">{viewer.reviewCount}</span> : null}
            </Link>
          )}
        </nav>
        <div className="account">
          <ThemeSwitch />
          {viewer ? (
            <Link href="/me" className="nav__me" aria-label="自分の投稿">
              {viewer.image ? <img src={viewer.image} alt="" width={24} height={24} /> : null}
              <span>{viewer.name}</span>
            </Link>
          ) : (
            <button type="button" className="nav__login" onClick={() => signInWithGitHub()} title="GitHub でログインします。画像の投稿にだけ必要です">
              ログイン
            </button>
          )}
        </div>
      </header>
      <main id="main" className="main" tabIndex={-1}>
        {children}
      </main>
      <footer className="colophon">
        <p>
          写真は <a href="https://commons.wikimedia.org/" rel="noopener">Wikimedia Commons</a> の CC0・CC BY・パブリックドメインの作品と、利用者の投稿です。{""}
          クレジットは各画像の詳細ページにあります。
        </p>
        <p className="colophon__links">
          <Link href="/about">使い方</Link>
          <Link href="/extension">Chrome 拡張</Link>
          <Link href="/docs/api">API</Link>
          <Link href="/docs/mcp">MCP</Link>
          <Link href="/terms">利用規約</Link>
          <a href="https://github.com/j19015/lgtmkit" rel="noopener">GitHub</a>
          {sponsorsUrl && (
            <a href={sponsorsUrl} rel="noopener">
              支援する
            </a>
          )}
        </p>
      </footer>
      <Toaster />
    </div>
  );
}
