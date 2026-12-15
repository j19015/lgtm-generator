import { defineConfig } from "void/config";

// Cloudflare のリソースは 2026-12-13 に作成済み（ID は秘密ではない）。
// Void が新しく作らず、これらを使うよう明示している。
export default defineConfig({
  routing: {
    typedRoutes: true,
    // ブラウザに置いておく時間。Void は名前にハッシュの付いた JS だけを 1 年置き、
    // 同じくハッシュ付きの CSS と、名前の変わらないフォントは毎回確かめに来る（max-age=0）。
    // CSS は中身が変わると名前が変わるので 7 日、フォントは差し替えることがまず無いので 30 日にする。
    // immutable にしないのは、この決まりが 404 にも付くため（デプロイの切り替わりで一時的に 404 になった CSS を長く覚えさせない）
    headers: {
      "/assets/*.css": ["Cache-Control: public, max-age=604800"],
      "/fonts/*": ["Cache-Control: public, max-age=2592000"],
    },
  },
  // ログインの設定は auth.ts（GitHub だけ。メールとパスワードは使わない）。
  // auth.providers に "github" を書くと、Secret が無いあいだ全ページが 500 になるので書かない
  worker: {
    compatibility_date: "2026-12-01",
    vars: {
      // 正規の URL。canonical・sitemap・構造化データと、workers.dev からの転送先に使う。
      // cron から画像を作るときに、フォントの URL を組み立てるのにも使う
      SITE_URL: "https://lgtmkit.com",
      // 投稿を審査できる人の GitHub ユーザー ID（数字、カンマ区切り）。j19015
      ADMIN_GITHUB_IDS: "51984968",
      // 以下はページに埋め込む公開の値（秘密ではない）。空のあいだはタグを出さない（middleware/03.seo.ts）
      // Google Search Console の HTML タグ（URL プレフィックスのプロパティ）の content
      GOOGLE_SITE_VERIFICATION: "",
      // Bing Webmaster Tools の HTML タグ（msvalidate.01）の content
      BING_SITE_VERIFICATION: "",
      // Cloudflare Web Analytics のサイトトークン（workers.dev はゾーンが無いので JS ビーコンで計測する）
      CF_WEB_ANALYTICS_TOKEN: "",
      // 支援のページ（GitHub Sponsors）。空のあいだはフッターと「使い方」に支援のリンクを出さない。
      // Sponsors の審査が通ってから "https://github.com/sponsors/j19015" を入れる
      SPONSORS_URL: "",
    },
  },
  cloudflare: {
    name: "lgtm-generator",
    workers_dev: true,
    // バージョンごとの確認用 URL（Void がデプロイ前の確認に使う）。今の Worker の設定と合わせる
    preview_urls: true,
    // 独自ドメイン（Cloudflare Registrar で 2026-12-14 に取得）。DNS と証明書は Cloudflare が用意する。
    // デプロイのトークンに lgtmkit.com ゾーンの「Workers Routes 編集」が要る
    routes: [{ pattern: "lgtmkit.com", custom_domain: true }],
    observability: { enabled: true },
    d1_databases: [
      {
        binding: "DB",
        database_name: "lgtm-generator",
        database_id: "ac9400e4-22c7-467a-856f-53611e3dff60",
        migrations_dir: "db/migrations",
      },
    ],
    r2_buckets: [{ binding: "STORAGE", bucket_name: "lgtm-generator-images" }],
    // LGTM の文字は Images binding の text() / draw() でサーバー側で焼き込む
    images: { binding: "IMAGES" },
    // API の回数の制限（src/limits.ts・middleware/01.security.ts）。1 つの IP（IPv6 は /64）あたり、period 秒に limit 回。
    // 数えるのは拠点ごとのおおよその数。namespace_id はアカウントの中で重ねない（1001〜1006・2001 は uchinoko が使っている）
    ratelimits: [
      { name: "LIMIT_READ", namespace_id: "3001", simple: { limit: 120, period: 60 } },
      { name: "LIMIT_WRITE", namespace_id: "3002", simple: { limit: 30, period: 60 } },
      { name: "LIMIT_CREATE", namespace_id: "3003", simple: { limit: 6, period: 60 } },
    ],
  },
  head: {
    titleTemplate: "%s — lgtmkit",
    htmlAttrs: { lang: "ja" },
    meta: [
      { charset: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#f4f2ec" },
      { name: "description", content: "クリックするだけで、LGTM 画像の Markdown がコピーされます。コードレビュー用の LGTM 画像ギャラリーです。" },
      // SNS で共有されたときの見え方。og:image は相対パスでも Void がリクエストの origin で絶対 URL にする
      { property: "og:site_name", content: "lgtmkit" },
      { property: "og:locale", content: "ja_JP" },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "/og.png?v=2" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "lgtmkit のロゴ。PR に貼る LGTM 画像" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    link: [
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  },
});
