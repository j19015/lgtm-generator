// GET /robots.txt  API とログイン後の画面は巡回しない。画像（/i/）と詳細ページは巡回してよい
import { defineHandler } from "void";
import { siteUrl } from "../src/site";

export const GET = defineHandler((c) => {
  const base = siteUrl(new URL(c.req.url).origin);
  const body = ["User-agent: *", "Allow: /", "Disallow: /api/", "Disallow: /admin", "Disallow: /me", "", `Sitemap: ${base}/sitemap.xml`, ""].join("\n");
  return c.text(body, 200, { "Cache-Control": "public, max-age=3600" });
});
