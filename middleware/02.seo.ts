// どのページにも付ける検索エンジン向けの head。
// canonical（並び替えなどのクエリを外した正規の URL）、ログイン後の画面の noindex、
// Search Console などの所有権確認タグ、Cloudflare Web Analytics の計測タグ
import { defineMiddleware } from "void";
import { isNoindexPath, siteUrl, siteVars } from "../src/site";

export default defineMiddleware(async (c, next) => {
  const path = c.req.path;
  if (path.startsWith("/api/") || path.startsWith("/i/")) return next();

  const vars = siteVars();
  const url = `${siteUrl(new URL(c.req.url).origin)}${path === "/" ? "/" : path.replace(/\/$/, "")}`;
  const prev = c.get("headDefaults") ?? {};

  const meta = [...(prev.meta ?? []), { property: "og:url", content: url }];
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

  c.set("headDefaults", {
    ...prev,
    meta,
    script,
    link: [...(prev.link ?? []), { rel: "canonical", href: url }],
  });
  await next();
});
