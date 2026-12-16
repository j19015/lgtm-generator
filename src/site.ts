// 検索エンジンと SNS 向けの共通の値と、小さな道具。
// URL は SITE_URL（void.config.ts）を正とする。独自ドメインに移ったら、そこを変えるだけで
// canonical・sitemap・構造化データがそろって切り替わる
import { env } from "cloudflare:workers";
import { splitLocale } from "./locale";

export const SITE_NAME = "lgtmkit";
export const SITE_TITLE = "lgtmkit — PR に貼る LGTM 画像";
export const SITE_TITLE_EN = "lgtmkit — LGTM images for pull requests";
export const SITE_DESCRIPTION =
  "クリックするだけで、LGTM 画像の Markdown がコピーされます。CC ライセンスの写真と利用者の投稿から作った、コードレビュー用の LGTM 画像ギャラリーです。";
export const SITE_DESCRIPTION_EN =
  "Click an image to copy its Markdown. A gallery of LGTM images for code review, made from Creative Commons photos and user uploads.";

type SiteVars = {
  SITE_URL?: string;
  // Google Search Console の所有権確認（HTML タグの content の値。公開される値で、秘密ではない）
  GOOGLE_SITE_VERIFICATION?: string;
  // Bing Webmaster Tools の所有権確認（同上）
  BING_SITE_VERIFICATION?: string;
  // Cloudflare Web Analytics のサイトトークン（ページに埋め込む値で、秘密ではない）
  CF_WEB_ANALYTICS_TOKEN?: string;
  // 支援のページ（GitHub Sponsors）の URL。空ならリンクを出さない
  SPONSORS_URL?: string;
};

export function siteVars(): SiteVars {
  return env as unknown as SiteVars;
}

export function siteUrl(fallbackOrigin?: string): string {
  return (siteVars().SITE_URL || fallbackOrigin || "").replace(/\/$/, "");
}

// 検索結果に出さないページ。ログインした本人や管理者だけが使う画面
const NOINDEX_PREFIXES = ["/me", "/admin"];

// 英語のページ（/en/me）も同じ扱い
export function isNoindexPath(path: string): boolean {
  const base = splitLocale(path).base;
  return NOINDEX_PREFIXES.some((p) => base === p || base.startsWith(`${p}/`));
}

// <script type="application/ld+json"> の中身。`</script>` で抜けられないよう < を逃がす
export function jsonLd(data: unknown) {
  return {
    type: "application/ld+json",
    innerHTML: JSON.stringify(data).replace(/</g, "\\u003c"),
  };
}
