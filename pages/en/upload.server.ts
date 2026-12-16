import { defineHead } from "void";

// 読み込みは日本語のページと同じ（投稿の残り枚数）
export { loader } from "../upload.server";

const description = "Turn a photo you took or a picture you drew into an LGTM image and share it in the gallery. Sign in with GitHub to upload.";

export const head = defineHead(() => ({
  title: "Upload your own photo",
  titleTemplate: "%s — lgtmkit",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "Upload your own photo — lgtmkit" },
    { property: "og:description", content: description },
  ],
}));
