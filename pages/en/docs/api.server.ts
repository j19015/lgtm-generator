import { defineHead } from "void";

const description = "Reference for the lgtmkit public API. List, search, or get a random LGTM image as JSON. No API key or sign-in needed.";

export const head = defineHead(() => ({
  title: "API",
  titleTemplate: "%s — lgtmkit",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "API — lgtmkit" },
    { property: "og:description", content: description },
  ],
}));
