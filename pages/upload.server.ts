import { defineHead } from "void";

const description = "自分で撮った写真や描いた絵から LGTM 画像を作り、みんなが使えるギャラリーに投稿できます。GitHub でログインして使います。";

export const head = defineHead(() => ({
  title: "手元の写真を投稿する",
  titleTemplate: "%s — lgtmkit",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "手元の写真を投稿する — lgtmkit" },
    { property: "og:description", content: description },
  ],
}));
