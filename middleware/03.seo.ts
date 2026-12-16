// どのページにも付ける検索エンジン向けの head。
// canonical（並び替えなどのクエリを外した正規の URL）、ログイン後の画面の noindex、
// Search Console などの所有権確認タグ、Cloudflare Web Analytics の計測タグ、
// 言語（英語のページ /en/… は <html lang="en">）と、英語版のあるページの hreflang（src/locale.ts）
import { defineMiddleware } from "void";
import { alternates, splitLocale } from "../src/locale";
import { isNoindexPath, siteUrl, siteVars } from "../src/site";

export default defineMiddleware(async (c, next) => {
  const path = c.req.path;
  if (path.startsWith("/api/") || path.startsWith("/i/")) return next();

  const vars = siteVars();
  const origin = siteUrl(new URL(c.req.url).origin);
  const url = `${origin}${path === "/" ? "/" : path.replace(/\/$/, "")}`;
  const { lang } = splitLocale(path);
  const prev = c.get("headDefaults") ?? {};

  const meta = [...(prev.meta ?? []), { property: "og:url", content: url }, { property: "og:locale", content: lang === "en" ? "en_US" : "ja_JP" }];
  // 共有の画像の説明（void.config.ts は日本語）を英語のページでは英語にする
  if (lang === "en") meta.push({ property: "og:image:alt", content: "The lgtmkit logo. LGTM images for pull requests" });
  if (alternates(path)) meta.push({ property: "og:locale:alternate", content: lang === "en" ? "ja_JP" : "en_US" });
  if (isNoindexPath(path)) meta.push({ name: "robots", content: "noindex, nofollow" });
  if (vars.GOOGLE_SITE_VERIFICATION) meta.push({ name: "google-site-verification", content: vars.GOOGLE_SITE_VERIFICATION });
  if (vars.BING_SITE_VERIFICATION) meta.push({ name: "msvalidate.01", content: vars.BING_SITE_VERIFICATION });

  const script = [...(prev.script ?? [])];
  // Cookie を使わず、IP も保存しない計測。トークンがあるときだけ読み込む
  if (vars.CF_WEB_ANALYTICS_TOKEN) {
    script.push({
      src: "https://static.cloudflareinsights.com/beacon.min.js",
      defer: "",
      "data-cf-beacon": JSON.stringify({ token: vars.CF_WEB_ANALYTICS_TOKEN }),
    });
  }

  // 言語ごとの URL を検索エンジンに伝える。日本語の外から来た人には英語を出してもらう（x-default）
  const link = [
    ...(prev.link ?? []),
    { rel: "canonical", href: url },
    // ロゴの字体。読み終わる前は代わりの字体で出て幅が変わるので、CSS より先に読み始める（第2期 S8）
    { rel: "preload", href: "/fonts/Anton-latin.woff2", as: "font", type: "font/woff2", crossorigin: "anonymous" },
  ];
  // 検索に出さないページ（/me）には言語の組を伝えない
  const pair = isNoindexPath(path) ? null : alternates(path);
  if (pair) {
    link.push(
      { rel: "alternate", hreflang: "ja", href: `${origin}${pair.ja}` },
      { rel: "alternate", hreflang: "en", href: `${origin}${pair.en}` },
      { rel: "alternate", hreflang: "x-default", href: `${origin}${pair.en}` },
    );
  }

  c.set("headDefaults", {
    ...prev,
    meta,
    script,
    link,
    htmlAttrs: { ...prev.htmlAttrs, lang },
  });
  await next();
});
