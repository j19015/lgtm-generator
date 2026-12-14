import { defineHead } from "void";

const description = "LGTM 画像ギャラリーの利用規約です。画像の使い方、投稿できる画像、禁止事項を定めています。";

export const head = defineHead(() => ({
  title: "利用規約",
  titleTemplate: "%s — lgtmkit",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "利用規約 — lgtmkit" },
    { property: "og:description", content: description },
  ],
}));
