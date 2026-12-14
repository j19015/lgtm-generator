import { defineHead } from "void";

export const head = defineHead(() => ({
  title: "Chrome 拡張",
  titleTemplate: "%s — lgtm",
  meta: [
    {
      name: "description",
      content: "GitHub のコメント欄のボタン、右クリック、ショートカットから LGTM 画像を貼れる Chrome 拡張です。",
    },
  ],
}));
