import { defineConfig } from "void/config";

// Cloudflare のリソースは 2026-12-13 に作成済み（ID は秘密ではない）。
// Void が新しく作らず、これらを使うよう明示している。
export default defineConfig({
  routing: {
    typedRoutes: true,
  },
  worker: {
    compatibility_date: "2026-12-01",
    vars: {
      // cron から画像を作るときに、フォントの URL を組み立てるのに使う
      SITE_URL: "https://lgtm-generator.koki-weben-main.workers.dev",
    },
  },
  cloudflare: {
    name: "lgtm-generator",
    workers_dev: true,
    // バージョンごとの確認用 URL（Void がデプロイ前の確認に使う）。今の Worker の設定と合わせる
    preview_urls: true,
    routes: [],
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
  },
  head: {
    titleTemplate: "%s — lgtm",
    htmlAttrs: { lang: "ja" },
    meta: [
      { charset: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#f4f2ec" },
    ],
    link: [{ rel: "icon", href: "/favicon.svg", type: "image/svg+xml" }],
  },
});
