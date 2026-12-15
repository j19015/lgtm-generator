// 言語ごとの URL。日本語は今までの URL、英語は先頭に /en を付ける。
// 英語版のあるページを足したら EN_PAGES に足す（ヘッダーの言語の切り替え、hreflang、sitemap がそろう）
export type Lang = "ja" | "en";

// 英語版のあるページ（日本語の URL で書く）
export const EN_PAGES = ["/docs", "/docs/api", "/docs/mcp", "/docs/github-action"] as const;

function hasEnglish(path: string): boolean {
  return (EN_PAGES as readonly string[]).includes(path);
}

// 日本語の URL を、その言語の URL にする。英語版の無いページは日本語の URL のまま返す。
// #節 や ?クエリ はそのまま残す
export function localePath<P extends string>(lang: Lang, path: P): P {
  if (lang === "ja") return path;
  const cut = path.search(/[?#]/);
  const base = cut < 0 ? path : path.slice(0, cut);
  return (hasEnglish(base) ? `/en${path}` : path) as P;
}

// URL のパスから、言語と、日本語の URL（言語を外したもの）を読む
export function splitLocale(path: string): { lang: Lang; base: string } {
  if (path === "/en" || path.startsWith("/en/")) return { lang: "en", base: path.slice(3) || "/" };
  return { lang: "ja", base: path };
}

// そのページの言語ごとの URL。英語版が無ければ null
export function alternates(path: string): Record<Lang, string> | null {
  const base = splitLocale(path.replace(/\/$/, "") || "/").base;
  return hasEnglish(base) ? { ja: base, en: `/en${base}` } : null;
}
