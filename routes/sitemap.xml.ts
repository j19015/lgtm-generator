// GET /sitemap.xml  固定のページと、公開中のすべての画像の詳細ページ（画像付き）
import { images } from "@schema";
import { defineHandler } from "void";
import { db, desc, eq } from "void/db";
import { EN_PAGES, localePath } from "../src/locale";
import { isNoindexPath, siteUrl } from "../src/site";

// サイトマップ1つに入れられる URL は 50,000 件まで。画像は日本語と英語の2つずつ載せるので、その半分弱。超えそうになったら分割する
const MAX_URLS = 22_000;

// 英語のページ（/en/…）は src/locale.ts の EN_PAGES から足す
const STATIC_PAGES = [
  "/",
  "/create",
  "/upload",
  "/about",
  "/extension",
  "/docs",
  "/docs/api",
  "/docs/mcp",
  "/docs/github-action",
  "/ranking",
  "/terms",
  // 自分の投稿（/en/me）のような検索に出さないページは載せない
  ...EN_PAGES.filter((p) => !isNoindexPath(p)).map((p) => localePath("en", p)),
];

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

export const GET = defineHandler(async (c) => {
  const base = siteUrl(new URL(c.req.url).origin);
  const rows = await db
    .select({ id: images.id, createdAt: images.createdAt, reviewedAt: images.reviewedAt })
    .from(images)
    .where(eq(images.status, "published"))
    .orderBy(desc(images.createdAt))
    .limit(MAX_URLS)
    .all();

  const latest = rows[0]?.createdAt;
  const urls = [
    ...STATIC_PAGES.map(
      (p) => `<url><loc>${esc(base + p)}</loc>${(p === "/" || p === "/en") && latest ? `<lastmod>${esc(latest)}</lastmod>` : ""}</url>`,
    ),
    ...rows.flatMap((r) =>
      [`/p/${r.id}`, `/en/p/${r.id}`].map(
        (path) =>
          `<url><loc>${esc(base + path)}</loc><lastmod>${esc(r.reviewedAt ?? r.createdAt)}</lastmod>` +
          `<image:image><image:loc>${esc(`${base}/i/${r.id}.webp`)}</image:loc></image:image></url>`,
      ),
    ),
  ];
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` +
    `${urls.join("\n")}\n</urlset>\n`;
  return c.body(xml, 200, { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" });
});
