import { defineHead } from "void";

// 読み込み（見本の画像）は日本語のページと同じ
export { loader } from "../../docs/github-action.server";

const description =
  "A GitHub Action that comments an LGTM image when a pull request is approved. Add one workflow file; no API key or extra secret needed.";

export const head = defineHead(() => ({
  title: "GitHub Action",
  titleTemplate: "%s — lgtmkit",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "GitHub Action — lgtmkit" },
    { property: "og:description", content: description },
  ],
}));
