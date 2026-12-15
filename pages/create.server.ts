import { defineHead } from "void";

const description = "誰でも使ってよい写真（CC0・CC BY・パブリックドメイン）を探して、LGTM の文字を載せた画像を作れます。作った画像はギャラリーに加わり、Markdown をコピーして PR に貼れます。";

export const head = defineHead(() => ({
  title: "ネットの写真から LGTM を作る",
  titleTemplate: "%s — lgtmkit",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "ネットの写真から LGTM を作る — lgtmkit" },
    { property: "og:description", content: description },
  ],
}));
