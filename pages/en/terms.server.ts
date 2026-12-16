import { defineHead } from "void";

const description = "Terms of use for the lgtmkit LGTM image gallery: how you may use images, what you may upload, and what we record.";

export const head = defineHead(() => ({
  title: "Terms of use",
  titleTemplate: "%s — lgtmkit",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "Terms of use — lgtmkit" },
    { property: "og:description", content: description },
  ],
}));
