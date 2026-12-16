import { defineHead } from "void";

// 読み込みは日本語のページと同じ（ログインしている人の投稿）
export { loader } from "../me.server";

export const head = defineHead(() => ({ title: "My uploads", titleTemplate: "%s — lgtmkit" }));
