import { defineHead } from "void";

const description =
  "Search photos anyone may use (CC0, CC BY, and public domain) and make an image with an LGTM caption. It joins the gallery, and you can copy its Markdown into your PR.";

export const head = defineHead(() => ({
  title: "Make an LGTM image from a photo",
  titleTemplate: "%s — lgtmkit",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "Make an LGTM image from a photo — lgtmkit" },
    { property: "og:description", content: description },
  ],
}));
