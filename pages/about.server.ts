import { defineHead } from "void";

const description = "LGTM 画像を PR に貼る手順と、写真のライセンス、投稿のルールをまとめています。";

export const head = defineHead(() => ({
  title: "使い方と規約",
  titleTemplate: "%s — lgtm",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "使い方と規約 — lgtm" },
    { property: "og:description", content: description },
  ],
}));
