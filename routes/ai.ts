// GET /ai  MCP の説明は /docs/mcp に移した（API の説明と /docs にまとめた）。古いリンクのために転送する
import { defineHandler } from "void";

export const GET = defineHandler((c) => c.redirect("/docs/mcp", 301));
