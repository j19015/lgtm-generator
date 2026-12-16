import { defineHead } from "void";

const description = "A Chrome extension that pastes LGTM images from a button in the GitHub comment box, the right-click menu, or a keyboard shortcut.";

export const head = defineHead(() => ({
  title: "Chrome extension",
  titleTemplate: "%s — lgtmkit",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "Chrome extension — lgtmkit" },
    { property: "og:description", content: description },
  ],
}));
