// 言語ごとの URL。日本語は今までの URL、英語は先頭に /en を付ける（トップは /en）。
// 英語版のあるページを足したら EN_PAGES か EN_PATTERNS に足す（ヘッダーの言語の切り替え、hreflang、sitemap がそろう）
import { isTag } from "./tags";
export type Lang = "ja" | "en";

// 英語版のある決まったページ（日本語の URL で書く）
export const EN_PAGES = [
  "/",
  "/create",
  "/upload",
  "/about",
  "/extension",
  "/terms",
  "/me",
  "/docs",
  "/docs/api",
  "/docs/mcp",
  "/docs/github-action",
  "/ranking",
] as const;
// 英語版のある、パスに値を含むページ（画像の詳細、週を指したランキング）。タグごとのページ（/tags/:tag）は hasEnglish で決まったタグだけ
const EN_PATTERNS = [/^\/p\/[A-Za-z0-9_-]+$/, /^\/ranking\/\d{4}-\d{2}-\d{2}$/];

function hasEnglish(path: string): boolean {
  const tag = path.match(/^\/tags\/([a-z-]+)$/);
  if (tag) return isTag(tag[1]);
  return (EN_PAGES as readonly string[]).includes(path) || EN_PATTERNS.some((re) => re.test(path));
}

// 日本語の URL（言語なし）を英語の URL にする。"/" は "/en"
function toEnglish(base: string): string {
  return base === "/" ? "/en" : `/en${base}`;
}

// 日本語の URL を、その言語の URL にする。英語版の無いページは日本語の URL のまま返す。
// #節 や ?クエリ はそのまま残す
export function localePath<P extends string>(lang: Lang, path: P): P {
  if (lang === "ja") return path;
  const cut = path.search(/[?#]/);
  const base = cut < 0 ? path : path.slice(0, cut);
  const rest = cut < 0 ? "" : path.slice(cut);
  return (hasEnglish(base) ? toEnglish(base) + rest : path) as P;
}

// URL のパスから、言語と、日本語の URL（言語を外したもの）を読む
export function splitLocale(path: string): { lang: Lang; base: string } {
  if (path === "/en" || path.startsWith("/en/")) return { lang: "en", base: path.slice(3) || "/" };
  return { lang: "ja", base: path };
}

// そのページの言語ごとの URL。英語版が無ければ null
export function alternates(path: string): Record<Lang, string> | null {
  const base = splitLocale(path.replace(/(.)\/$/, "$1")).base;
  return hasEnglish(base) ? { ja: base, en: toEnglish(base) } : null;
}

// 言語の切り替え（ヘッダーとフッター）の行き先。同じページの反対の言語、無ければ反対の言語のトップ（GitHub Docs と同じ）。
// same: 同じページへ行くか（行くときだけ ?クエリ と #節 を引き継ぐ）
export function switchTarget(path: string): { href: string; lang: Lang; same: boolean } {
  const lang: Lang = splitLocale(path).lang === "en" ? "ja" : "en";
  const pair = alternates(path);
  if (pair) return { href: pair[lang], lang, same: true };
  return { href: lang === "en" ? "/en" : "/", lang, same: false };
}

// ブラウザが日本語を読めるか（Accept-Language のどこかに q>0 の ja がある）。言語の指定が無いとき（検索エンジンの巡回など）も true。
// 英語の OS や ブラウザで日本語も足している日本の開発者が多いので、1番目だけでは決めない
export function prefersJapanese(acceptLanguage: string | undefined): boolean {
  const header = (acceptLanguage ?? "").trim();
  if (header === "" || header === "*") return true;
  return header.split(",").some((part) => {
    const [tag, ...params] = part.trim().toLowerCase().split(";");
    if (tag !== "ja" && !tag.startsWith("ja-")) return false;
    const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
    return !q || Number(q.slice(2)) > 0;
  });
}

// 日本語のページで「English」への案内を閉じたことを覚える Cookie
export const LANG_HINT_COOKIE = "lgtm_lang_hint";

// 画面が API を呼ぶときに、いまのページの言語を伝えるヘッダー。API の失敗の文をその言語で返す。
// 付いていないとき（拡張・MCP・ほかの道具）は今までどおり日本語
export const LANG_HEADER = "X-Lgtm-Lang";

export function requestLang(value: string | undefined | null): Lang {
  return value === "en" ? "en" : "ja";
}

// API の中で、頼んだ画面の言語の文を選ぶ。t("日本語", "English")
// 引数は LANG_HEADER の値か、requestLang() で読んだ言語
export function apiText(header: string | undefined | null): <T>(ja: T, en: T) => T {
  const lang = requestLang(header);
  return (ja, en) => (lang === "en" ? en : ja);
}
