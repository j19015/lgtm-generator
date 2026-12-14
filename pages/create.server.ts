import { defineHead } from "void";

const description = "CC ライセンスの写真を探して、LGTM の文字を載せた画像を作れます。作った画像はギャラリーに加わり、Markdown をコピーして PR に貼れます。";

export const head = defineHead(() => ({
  title: "写真から LGTM を作る",
  titleTemplate: "%s — lgtmkit",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "写真から LGTM を作る — lgtmkit" },
    { property: "og:description", content: description },
  ],
}));
