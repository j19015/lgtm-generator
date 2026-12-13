import { defineHead } from "void";

export const head = defineHead(() => ({
  title: "写真から LGTM を作る",
  titleTemplate: "%s — lgtm",
  meta: [{ name: "description", content: "CC ライセンスの写真を探して、LGTM の文字を載せた画像を作れます。" }],
}));
