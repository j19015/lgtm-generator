import { defineHead } from "void";

const description = "lgtmkit の LGTM 画像を、自分の道具から使う方法をまとめています。";

export const head = defineHead(() => ({
  title: "API・MCP",
  titleTemplate: "%s — lgtmkit",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "API・MCP — lgtmkit" },
    { property: "og:description", content: description },
  ],
}));
