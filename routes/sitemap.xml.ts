// GET /sitemap.xml  固定のページと、タグごとのページと、公開中のすべての画像の詳細ページ（画像付き）
import { images } from "@schema";
import { defineHandler } from "void";
import { db, desc, eq } from "void/db";
import { EN_PAGES, localePath } from "../src/locale";
import { isNoindexPath, siteUrl } from "../src/site";
import { tagPagePath } from "../src/gallery-sort";
import { MIN_INDEXED_TAG_IMAGES, TAGS, parseTags } from "../src/tags";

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
    .select({ id: images.id, createdAt: images.createdAt, reviewedAt: images.reviewedAt, tags: images.tags })
    .from(images)
    .where(eq(images.status, "published"))
    .orderBy(desc(images.createdAt))
    .limit(MAX_URLS)
    .all();

  const latest = rows[0]?.createdAt;
  // タグごとのページ（/tags/cat）。枚数は読んだ行から数える（D1 をもう一度読まない）。少ないタグはページが noindex なので載せない
  const perTag = new Map<string, { n: number; latest: string }>();
  for (const r of rows) {
    // 画像の詳細と同じく、公開した日（確認した日）を使う
    const at = r.reviewedAt ?? r.createdAt;
    for (const t of parseTags(r.tags)) {
      const cur = perTag.get(t);
      if (!cur) perTag.set(t, { n: 1, latest: at });
      else {
        cur.n++;
        if (at > cur.latest) cur.latest = at;
      }
    }
  }
  const tagPages = TAGS.flatMap((t) => {
    const s = perTag.get(t.key);
    if (!s || s.n < MIN_INDEXED_TAG_IMAGES) return [];
    return [tagPagePath(t.key), localePath("en", tagPagePath(t.key))].map(
      (p) => `<url><loc>${esc(base + p)}</loc><lastmod>${esc(s.latest)}</lastmod></url>`,
    );
  });
  const urls = [
    ...STATIC_PAGES.map(
      (p) => `<url><loc>${esc(base + p)}</loc>${(p === "/" || p === "/en") && latest ? `<lastmod>${esc(latest)}</lastmod>` : ""}</url>`,
    ),
    ...tagPages,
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
