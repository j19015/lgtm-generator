import { Link, useLinkStatus, useRouter, useShared } from "@void/react";
import { isGalleryPath } from "../src/gallery-sort";
import { SignInButton } from "../components/SignInButton";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { LANG_HINT_COOKIE, switchTarget } from "../src/locale";
import "../components/lang-hint.css";
import "../components/footer.css";
import { LangMenu } from "../components/LangMenu";
import { ThemeSwitch } from "../components/ThemeSwitch";
import { localePath, useLang } from "../components/i18n";
import "../components/skip-link.css";
import "../components/touch-targets.css";
import "./misc.css";
import { Toaster } from "../components/Toast";
import "./style.css";
import "./transitions.css";
import "./polish.css";

export default function Layout({ children }: { children: ReactNode }) {
  const { viewer, sponsorsUrl, englishHint } = useShared();
  // 画面の言語。英語のページ（/en/…）ではヘッダーとフッターも英語にする。リンク先に英語版があれば英語版へ
  const lang = useLang();
  const en = lang === "en";
  // 言語の切り替え（ヘッダーとフッターの「English / 日本語」）。英語版の無いページ（審査など）では反対の言語のトップへ
  const other = switchTarget(useRouter().path);
  // 「作る」は写真から作る画面と投稿の画面の両方を受け持つ
  const onCreate = useLinkStatus(localePath(lang, "/create")).current;
  const onUpload = useLinkStatus(localePath(lang, "/upload")).current;
  // 「API・MCP」は /docs 以下のどのページでも選ばれた見た目にする
  const onDocs = useLinkStatus(localePath(lang, "/docs"), { activeMatch: "prefix" }).active;
  // 画像の詳細（/p/…）はギャラリーの中の 1 枚なので、「ギャラリー」を選ばれた見た目にする
  const onHome = useLinkStatus(localePath(lang, "/")).current;
  // /p だけのページは無いので型付きのルートに無い。比べるのは文字列だけなので型を合わせる
  const onDetail = useLinkStatus((en ? "/en/p" : "/p") as "/", { activeMatch: "prefix" }).active;
  // タグごとのページ（/tags/cat）もギャラリー
  const onTag = useLinkStatus((en ? "/en/tags" : "/tags") as "/", { activeMatch: "prefix" }).active;
  const onGallery = onHome || onDetail || onTag;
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
  // <html lang> はサーバーが最初の読み込みのときだけ入れる（middleware/03.seo.ts）。ページの中を移ったときはここで合わせる
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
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
    // ギャラリーの中（トップとタグごとのページ）を移るのは、タグを選び直しただけなので「別のページ」にしない
    const moved = lastPath.current !== null && lastPath.current !== path && !(isGalleryPath(lastPath.current) && isGalleryPath(path));
    lastPath.current = path;
    const wasPop = popped.current;
    popped.current = false;
    if (!moved || wasPop) return;
    const main = document.getElementById("main");
    const active = document.activeElement;
    if (main && active && active !== document.body && main.contains(active)) return;
    main?.focus({ preventScroll: true });
  });
  const onExtension = useLinkStatus(localePath(lang, "/extension")).current;
  const onAbout = useLinkStatus(localePath(lang, "/about")).current;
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
        {en ? "Skip to content" : "本文へ移動"}
      </a>
      <header className="masthead">
        <Link href={localePath(lang, "/")} className="wordmark" aria-label={en ? "lgtmkit home" : "lgtmkit トップ"}>
          <span className="wordmark__mark">LGTM</span>
          {/* サービスの名前。アドレス（lgtmkit.com）と画面の名前をそろえる */}
          <span className="wordmark__sub">lgtmkit</span>
        </Link>
        <nav ref={navRef} className="nav" aria-label={en ? "Main" : "メイン"}>
          <Link href={localePath(lang, "/")} aria-current={onGallery ? "page" : undefined}>
            {en ? "Gallery" : "ギャラリー"}
          </Link>
          <Link href={localePath(lang, "/create")} aria-current={onCreate || onUpload ? "page" : undefined}>
            {en ? "Create" : "作る"}
          </Link>
          <Link href={localePath(lang, "/extension")}>{en ? "Chrome extension" : "Chrome 拡張"}</Link>
          {/* MCP（AI のレビュー）と API の入口。「開発者向け」だと何があるか分からないので、中身の名前で出す */}
          <Link href={localePath(lang, "/docs")} aria-current={onDocs ? "page" : undefined}>
            {en ? "API & MCP" : "API・MCP"}
          </Link>
          <Link href={localePath(lang, "/about")}>{en ? "How to use" : "使い方"}</Link>
          {viewer?.isAdmin && (
            <Link
              href="/admin"
              aria-label={viewer.reviewCount ? (en ? `Review (${viewer.reviewCount})` : `審査（${viewer.reviewCount}件）`) : undefined}
            >
              {en ? "Review" : "審査"}
              {viewer.reviewCount ? <span className="nav__count">{viewer.reviewCount}</span> : null}
            </Link>
          )}
        </nav>
        <div className="account">
          <LangMenu lang={lang} target={other} />
          <ThemeSwitch />
          {viewer ? (
            <Link href={localePath(lang, "/me")} className="nav__me" aria-label={en ? "My uploads" : "自分の投稿"}>
              {viewer.image ? <img src={viewer.image} alt="" width={24} height={24} /> : null}
              <span>{viewer.name}</span>
            </Link>
          ) : (
            <SignInButton
              className="nav__login"
              busyLabel={en ? "Redirecting…" : "移動中…"}
              title={en ? "Sign in with GitHub. Only needed to upload images" : "GitHub でログインします。画像の投稿にだけ必要です"}
            >
              {en ? "Sign in" : "ログイン"}
            </SignInButton>
          )}
        </div>
      </header>
      {englishHint && <EnglishHint href={englishHint} />}
      <main id="main" className="main" tabIndex={-1}>
        {children}
      </main>
      {/* フッター。リンクを「画像・ツール・lgtmkit」の3列に分け、下にロゴを大きく置く（footer.design の Grid・Large Type の型）。
          並びは components/footer.css */}
      <footer className="colophon">
        <div className="colophon__top">
          {en ? (
            <p className="colophon__note">
              Photos are CC0, CC BY, and public domain works from <a href="https://commons.wikimedia.org/" rel="noopener">Wikimedia Commons</a>, plus
              user uploads. Credits are on each image’s detail page.
            </p>
          ) : (
            <p className="colophon__note">
              写真は <a href="https://commons.wikimedia.org/" rel="noopener">Wikimedia Commons</a> の CC0・CC BY・パブリックドメインの作品と、利用者の投稿です。{""}
              クレジットは各画像の詳細ページにあります。
            </p>
          )}
          <nav className="colophon__cols" aria-label={en ? "Footer" : "フッター"}>
            <div className="colophon__col">
              <h2 className="colophon__head">{en ? "Images" : "画像"}</h2>
              <ul>
                <li>
                  <Link href={localePath(lang, "/")}>{en ? "Gallery" : "ギャラリー"}</Link>
                </li>
                <li>
                  <Link href={localePath(lang, "/ranking")}>{en ? "Weekly ranking" : "週間ランキング"}</Link>
                </li>
                <li>
                  <Link href={localePath(lang, "/create")}>{en ? "Make from a photo" : "写真から作る"}</Link>
                </li>
                <li>
                  <Link href={localePath(lang, "/upload")}>{en ? "Upload" : "投稿する"}</Link>
                </li>
              </ul>
            </div>
            <div className="colophon__col">
              <h2 className="colophon__head">{en ? "Tools" : "ツール"}</h2>
              <ul>
                <li>
                  <Link href={localePath(lang, "/extension")}>{en ? "Chrome extension" : "Chrome 拡張"}</Link>
                </li>
                <li>
                  <Link href={localePath(lang, "/docs/github-action")}>GitHub Action</Link>
                </li>
                <li>
                  <Link href={localePath(lang, "/docs/api")}>API</Link>
                </li>
                <li>
                  <Link href={localePath(lang, "/docs/mcp")}>MCP</Link>
                </li>
              </ul>
            </div>
            <div className="colophon__col">
              <h2 className="colophon__head">lgtmkit</h2>
              <ul>
                <li>
                  <Link href={localePath(lang, "/about")}>{en ? "How to use" : "使い方"}</Link>
                </li>
                <li>
                  <Link href={localePath(lang, "/terms")}>{en ? "Terms" : "利用規約"}</Link>
                </li>
                <li>
                  <a href="https://github.com/j19015/lgtmkit" rel="noopener">
                    GitHub
                  </a>
                </li>
                {sponsorsUrl && (
                  <li>
                    <a href={sponsorsUrl} rel="noopener">
                      {en ? "Sponsor" : "支援する"}
                    </a>
                  </li>
                )}
                <li>
                  <LangSwitch target={other} />
                </li>
              </ul>
            </div>
          </nav>
        </div>
        {/* 飾りのロゴ。読み上げには出さない（名前はヘッダーにある） */}
        <p className="colophon__mark" aria-hidden="true">
          LGTM
        </p>
      </footer>
      <Toaster />
    </div>
  );
}

// フッターの反対の言語へのリンク（ヘッダーは components/LangMenu.tsx）。名前はその言語で書く。
// <html lang> を変えるため、ページごと読み直す
function LangSwitch({ target }: { target: ReturnType<typeof switchTarget> }) {
  const carry = (e: { currentTarget: HTMLAnchorElement }) => {
    if (target.same) e.currentTarget.href = target.href + location.search + location.hash;
  };
  return (
    <a href={target.href} hrefLang={target.lang} lang={target.lang} onFocus={carry} onPointerDown={carry} onClick={carry}>
      {target.lang === "en" ? "English" : "日本語"}
    </a>
  );
}

// 日本語のページを、日本語を1番に望まないブラウザで開いた人への案内（middleware/02.viewer.ts が URL を渡す）。
// 自動では移さない。英語版はページごと読み直す（<html lang> を変えるため）。閉じたら1年は出さない
// 閉じたことは、この読み込みのあいだ覚えておく（閉じる前に先読みしたページのデータには、案内の URL が残っているため）
let hintDismissed = false;
function EnglishHint({ href }: { href: string }) {
  const [open, setOpen] = useState(true);
  if (!open || (typeof window !== "undefined" && hintDismissed)) return null;
  return (
    <aside className="lang-hint" lang="en" aria-label="Language">
      <p>
        This page is also available in English.{" "}
        <a href={href} hrefLang="en" onClick={(e) => (e.currentTarget.href = href + location.search + location.hash)}>
          Read in English
        </a>
      </p>
      <button
        type="button"
        className="lang-hint__close"
        aria-label="Dismiss"
        onClick={() => {
          const secure = location.protocol === "https:" ? "; Secure" : "";
          document.cookie = `${LANG_HINT_COOKIE}=0; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
          hintDismissed = true;
          setOpen(false);
          document.getElementById("main")?.focus({ preventScroll: true });
        }}
      >
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
    </aside>
  );
}
