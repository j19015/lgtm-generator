import { defineHead } from "void";

const description = "GitHub のコメント欄のボタン、右クリック、ショートカットから LGTM 画像を貼れる Chrome 拡張です。";

export const head = defineHead(() => ({
  title: "Chrome 拡張",
  titleTemplate: "%s — lgtmkit",
  meta: [
    { name: "description", content: description },
    // SNS で共有されたときのカード。ほかのページと同じく題と説明を出す
    { property: "og:title", content: "Chrome 拡張 — lgtmkit" },
    { property: "og:description", content: description },
  ],
}));
