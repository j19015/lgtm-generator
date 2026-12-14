import { defineHead } from "void";

export const head = defineHead(() => ({
  title: "画像を投稿する",
  titleTemplate: "%s — lgtm",
  meta: [{ name: "description", content: "自分で撮った写真や描いた絵から LGTM 画像を作り、みんなが使えるギャラリーに投稿できます。" }],
}));
