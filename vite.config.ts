import { defineConfig } from "vite";
import { voidPlugin } from "void";
import { voidReact } from "@void/react/plugin";

export default defineConfig({
  plugins: [
    voidPlugin(),
    voidReact({
      react: { compiler: true },
      // リンクにカーソルを置いた・指で触れた時点で次のページを読み始める。読んだページは 30 秒は
      // そのまま使い、5 分までは先に見せてから裏で読み直す（stale-while-revalidate）
      prefetch: { defaultStrategy: "hover", cacheFor: ["30s", "5m"] },
      // ページを移るときに、ちらつかせず短く溶け合わせる（pages/transitions.css）
      viewTransitions: true,
    }),
  ],
});
