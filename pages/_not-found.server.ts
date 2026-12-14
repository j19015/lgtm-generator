import { defineHead } from "void";

export const head = defineHead(() => ({
  title: "ページが見つかりません",
  meta: [{ name: "robots", content: "noindex" }],
}));
