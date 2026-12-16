import { defineHead } from "void";

const description = "Use lgtmkit LGTM images from your own tools: a REST API, an MCP server for AI reviewers, a GitHub Action, and a Chrome extension.";

export const head = defineHead(() => ({
  title: "API & MCP",
  titleTemplate: "%s — lgtmkit",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "API & MCP — lgtmkit" },
    { property: "og:description", content: description },
  ],
}));
