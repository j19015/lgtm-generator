import { defineHead } from "void";

const description = "How to paste LGTM images into PRs, the photo licenses we use, and the rules for uploading.";

export const head = defineHead(() => ({
  title: "How to use",
  titleTemplate: "%s — lgtmkit",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "How to use — lgtmkit" },
    { property: "og:description", content: description },
  ],
}));
