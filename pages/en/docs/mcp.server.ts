import { defineHead } from "void";

// 読み込み（見本の画像と URL）は日本語のページと同じ
export { loader } from "../../docs/mcp.server";

const description =
  "An MCP server that lets AI agents such as Claude Code attach an LGTM image when they approve a pull request. No sign-in or API key needed.";

export const head = defineHead(() => ({
  title: "MCP server",
  titleTemplate: "%s — lgtmkit",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "MCP server — lgtmkit" },
    { property: "og:description", content: description },
  ],
}));
