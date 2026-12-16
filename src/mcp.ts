// MCP（Model Context Protocol）サーバーの本体。POST /mcp（routes/mcp.ts）から呼ぶ。
// Claude Code などの AI が PR を承認するときに、LGTM 画像の Markdown を取りに来る。
//
// - 読み取り専用で、ログインはいらない（公開の /api/images と同じものしか返さない）
// - 状態を持たない。セッション ID は出さず、1 回の POST に 1 回の JSON で答える（SSE は使わない）
// - 新しい版（2026-07-28: initialize なし、毎回 _meta に版を載せる）と、
//   古い版（2025-03-26〜2025-11-25: initialize で版を決める）の両方に答える。
//   Claude Code など、まだ古い版で話すクライアントが多いため
//
// DB には触らない。画像を探す処理は deps として受け取る（src/mcp-tools.ts）
import { CAPTION_GROUPS } from "./captions";
import { parseFilter } from "./filter";
import type { PublicImage } from "./present";

export const MODERN_VERSIONS = ["2026-07-28"] as const;
export const LEGACY_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"] as const;
const SUPPORTED = [...MODERN_VERSIONS, ...LEGACY_VERSIONS];

const SERVER_INFO = { name: "lgtmkit", title: "lgtmkit.com", version: "1.0.0" };

const META_VERSION = "io.modelcontextprotocol/protocolVersion";
const META_SERVER_INFO = "io.modelcontextprotocol/serverInfo";

// JSON-RPC と MCP のエラーコード
const PARSE_ERROR = -32700;
const INVALID_REQUEST = -32600;
const METHOD_NOT_FOUND = -32601;
const INVALID_PARAMS = -32602;
const HEADER_MISMATCH = -32020;
const UNSUPPORTED_VERSION = -32022;

const CAPTION_KEYS = Object.keys(CAPTION_GROUPS);

export const INSTRUCTIONS = [
  "lgtmkit.com serves LGTM images for code review.",
  "When you approve a pull request (or post a review that says it looks good), call get_lgtm_image",
  "and put the returned markdown on its own line at the end of the comment.",
  "For a specific motif (cat, dog, bird, mountain, 猫...), pass it as get_lgtm_image's query.",
  "Use search_lgtm_images only when the user wants to choose from several candidates.",
  "Never change the markdown: the link to the detail page carries the photo credit required by the license.",
].join(" ");

export type SearchDeps = {
  // query に合う公開中の画像から、ランダムに limit 枚。query が無ければ全体から
  find(opts: { query?: string; caption?: string; limit: number }): Promise<PublicImage[]>;
};

type Json = Record<string, unknown>;
type RpcId = string | number | null;

export type McpResponse = { status: number; body?: unknown };

const TOOLS = [
  {
    name: "get_lgtm_image",
    title: "LGTM 画像をおまかせで1枚",
    description:
      "Returns one random LGTM image as ready-to-paste Markdown. Call this when approving a pull request and append the markdown to the approval comment. Optionally narrow it down with words (e.g. cat, otter, 猫) or by the printed text.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          maxLength: 60,
          description:
            "Optional words matched against the photo title, author, uploader and the printed text (use caption to choose the text). Space-separated words must all match. English words match from the start of a word; common Japanese words (猫, 犬, 海...) are also searched in English.",
        },
        caption: {
          type: "string",
          enum: CAPTION_KEYS,
          description: "Optional printed text: lgtm (LGTM, LGTM!, LGTM!!), ship-it or approved.",
        },
      },
      additionalProperties: false,
    },
    outputSchema: imageListSchema(),
    annotations: { readOnlyHint: true, openWorldHint: false, idempotentHint: false },
  },
  {
    name: "search_lgtm_images",
    title: "LGTM 画像を探す",
    description:
      "Searches LGTM images by words (same rules as get_lgtm_image) and returns up to `limit` random candidates, each with ready-to-paste Markdown. Pick one and paste its markdown as is.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", minLength: 1, maxLength: 60, description: "Words such as cat, sea otter or 猫." },
        caption: {
          type: "string",
          enum: CAPTION_KEYS,
          description: "Optional printed text: lgtm (LGTM, LGTM!, LGTM!!), ship-it or approved.",
        },
        limit: { type: "integer", minimum: 1, maximum: 10, default: 5 },
      },
      required: ["query"],
      additionalProperties: false,
    },
    outputSchema: imageListSchema(),
    annotations: { readOnlyHint: true, openWorldHint: false, idempotentHint: false },
  },
];

const PROMPTS = [
  {
    name: "approve_with_lgtm",
    title: "LGTM 画像つきで承認する",
    description: "Review the current pull request and, if it looks good, approve it with an LGTM image.",
    arguments: [{ name: "pr", description: "PR number or URL (optional)", required: false }],
  },
];

function imageListSchema() {
  return {
    type: "object",
    properties: {
      images: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string" },
            caption: { type: "string" },
            markdown: { type: "string" },
            imageUrl: { type: "string" },
            pageUrl: { type: "string" },
            title: { type: ["string", "null"] },
            // API（/api/images）の credit と同じ形。投稿の画像は null で、uploader に投稿者が入る
            credit: {
              type: ["object", "null"],
              properties: {
                title: { type: ["string", "null"] },
                creator: { type: ["string", "null"] },
                creatorUrl: { type: ["string", "null"] },
                sourceUrl: { type: ["string", "null"] },
                license: { type: ["string", "null"] },
                licenseUrl: { type: ["string", "null"] },
              },
            },
            // 1 行で出すとき用の「作者, ライセンス」
            creditText: { type: ["string", "null"] },
            uploader: { type: ["object", "null"], properties: { name: { type: ["string", "null"] } } },
          },
          required: ["id", "markdown", "imageUrl", "pageUrl"],
        },
      },
    },
    required: ["images"],
  };
}

export async function handleMcp(req: Request, deps: SearchDeps): Promise<McpResponse> {
  let msg: unknown;
  try {
    msg = await req.json();
  } catch {
    return { status: 400, body: rpcError(null, PARSE_ERROR, "Parse error") };
  }
  if (Array.isArray(msg)) {
    return { status: 400, body: rpcError(null, INVALID_REQUEST, "Batch requests are not supported") };
  }
  if (!isObject(msg) || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
    return { status: 400, body: rpcError(null, INVALID_REQUEST, "Invalid request") };
  }

  const method = msg.method;
  const isNotification = !("id" in msg);
  const id = (msg.id ?? null) as RpcId;
  const params = isObject(msg.params) ? msg.params : {};

  // 通知（notifications/initialized など）は受け取るだけ
  if (isNotification) return { status: 202 };

  const meta = isObject(params._meta) ? params._meta : {};
  const modernVersion = typeof meta[META_VERSION] === "string" ? (meta[META_VERSION] as string) : null;
  const header = (name: string) => req.headers.get(name);

  if (modernVersion !== null) {
    // 新しい版: ヘッダーと本文が食い違っていたら断る（中継機がヘッダーで振り分けるため）
    // 古い版の番号が _meta で来ても、状態を持たない形でそのまま答える（data.supported から選び直したクライアントを弾かない）
    if (!(SUPPORTED as readonly string[]).includes(modernVersion)) {
      return {
        status: 400,
        body: rpcError(id, UNSUPPORTED_VERSION, "Unsupported protocol version", { supported: SUPPORTED, requested: modernVersion }),
      };
    }
    const mismatch = checkHeaders(header, modernVersion, method, params);
    if (mismatch) return { status: 400, body: rpcError(id, HEADER_MISMATCH, `Header mismatch: ${mismatch}`) };

    const result = await dispatch(method, params, deps, "modern");
    if (!result) return { status: 404, body: rpcError(id, METHOD_NOT_FOUND, `Method not found: ${method}`) };
    if ("error" in result) return { status: 200, body: rpcError(id, result.error.code, result.error.message) };
    return {
      status: 200,
      body: {
        jsonrpc: "2.0",
        id,
        result: { resultType: "complete", ...result.ok, _meta: { [META_SERVER_INFO]: SERVER_INFO } },
      },
    };
  }

  // 新しい版のヘッダーなのに _meta に版が無いものは、ヘッダーと本文の食い違いとして断る
  const headerVersion = header("mcp-protocol-version");
  if (headerVersion && (MODERN_VERSIONS as readonly string[]).includes(headerVersion) && method !== "initialize") {
    return { status: 400, body: rpcError(id, HEADER_MISMATCH, "Header mismatch: _meta protocolVersion is missing") };
  }

  // 古い版
  if (method === "initialize") {
    const requested = typeof params.protocolVersion === "string" ? params.protocolVersion : "";
    const version = (LEGACY_VERSIONS as readonly string[]).includes(requested) ? requested : LEGACY_VERSIONS[0];
    return {
      status: 200,
      body: {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: version,
          capabilities: { tools: {}, prompts: {} },
          serverInfo: SERVER_INFO,
          instructions: INSTRUCTIONS,
        },
      },
    };
  }
  if (headerVersion && !(SUPPORTED as readonly string[]).includes(headerVersion)) {
    return {
      status: 400,
      body: rpcError(id, UNSUPPORTED_VERSION, "Unsupported protocol version", { supported: SUPPORTED, requested: headerVersion }),
    };
  }
  if (method === "ping") return { status: 200, body: { jsonrpc: "2.0", id, result: {} } };

  const result = await dispatch(method, params, deps, "legacy");
  if (!result) return { status: 200, body: rpcError(id, METHOD_NOT_FOUND, `Method not found: ${method}`) };
  if ("error" in result) return { status: 200, body: rpcError(id, result.error.code, result.error.message) };
  return { status: 200, body: { jsonrpc: "2.0", id, result: result.ok } };
}

type Outcome = { ok: Json } | { error: { code: number; message: string } } | null;

async function dispatch(method: string, params: Json, deps: SearchDeps, era: "modern" | "legacy"): Promise<Outcome> {
  // 一覧は誰にでも同じものを返すので、共有のキャッシュに置いてよい
  const cacheable = era === "modern" ? { ttlMs: 3_600_000, cacheScope: "public" } : {};
  switch (method) {
    case "server/discover":
      if (era !== "modern") return null;
      return {
        ok: {
          supportedVersions: SUPPORTED,
          capabilities: { tools: {}, prompts: {} },
          instructions: INSTRUCTIONS,
          ...cacheable,
        },
      };
    case "tools/list":
      return { ok: { tools: TOOLS, ...cacheable } };
    case "prompts/list":
      return { ok: { prompts: PROMPTS, ...cacheable } };
    case "prompts/get":
      return getPrompt(params);
    case "tools/call":
      return callTool(params, deps);
    default:
      return null;
  }
}

function getPrompt(params: Json): Outcome {
  if (params.name !== "approve_with_lgtm") return invalid(`Unknown prompt: ${String(params.name)}`);
  const args = isObject(params.arguments) ? params.arguments : {};
  const pr = typeof args.pr === "string" && args.pr.trim() ? args.pr.trim().slice(0, 200) : "the current pull request";
  const text = [
    `Review ${pr}.`,
    "If you find problems, leave review comments and do not approve.",
    "If it looks good, call the get_lgtm_image tool and approve the pull request",
    "with a short summary of what you checked, followed by the returned markdown on its own line.",
  ].join(" ");
  return {
    ok: {
      description: PROMPTS[0].description,
      messages: [{ role: "user", content: { type: "text", text } }],
    },
  };
}

async function callTool(params: Json, deps: SearchDeps): Promise<Outcome> {
  const name = params.name;
  const args = isObject(params.arguments) ? params.arguments : {};
  // 知らない引数は黙って捨てずに知らせる（inputSchema の additionalProperties: false のとおりに。第2期 V4）。
  // プロトコルのエラーではなくツールの失敗（isError）で返す。AI が読んで引数を直せるように（MCP の仕様の勧め）
  const known = name === "get_lgtm_image" ? ["query", "caption"] : name === "search_lgtm_images" ? ["query", "caption", "limit"] : null;
  const unknown = known ? Object.keys(args).filter((k) => !known.includes(k)) : [];
  if (unknown.length) return toolError(`Unknown argument(s): ${unknown.join(", ")}. Allowed: ${known?.join(", ")}`);
  // 省略を null で送るクライアントもあるので、null は「指定なし」として扱う
  const caption = args.caption ?? undefined;
  if (caption !== undefined && !CAPTION_KEYS.includes(caption as string)) {
    return invalid(`caption must be one of ${CAPTION_KEYS.join(", ")}`);
  }
  if (name === "get_lgtm_image") {
    const query = optionalString(args.query, 60);
    if (query === false) return invalid("query must be a string of up to 60 characters");
    let found = await deps.find({ query, caption: caption as string | undefined, limit: 1 });
    let note = "";
    // 記号だけの言葉は絞り込みに使えない（API の q と同じく無視する）。黙って無視せず、そう伝える（第2期 V13）
    if (query && !parseFilter(query, undefined).q) note = `"${query}" has no searchable words, so it was ignored.\n\n`;
    // 合うものが無くても、承認コメントには何か貼れるようにする。文字（caption）の指定は守り、言葉の条件だけを外す（第2期 V5）
    if (found.length === 0 && query && caption) {
      found = await deps.find({ caption: caption as string, limit: 1 });
      if (found.length) note = `No image matched "${query}", so here is a random one with the requested caption.\n\n`;
    }
    if (found.length === 0 && (query || caption)) {
      found = await deps.find({ limit: 1 });
      note = `No image matched${query ? ` "${query}"` : ""}${caption ? ` with caption ${String(caption)}` : ""}, so here is a random one.\n\n`;
    }
    if (found.length === 0) return toolError("No LGTM images are available yet.");
    return toolResult(found, `${note}Paste this Markdown as is:\n\n${found[0].markdown}`);
  }
  if (name === "search_lgtm_images") {
    const query = optionalString(args.query, 60);
    if (!query) return invalid("query is required (words of up to 60 characters)");
    // 記号だけの言葉は空になり、絞り込まずに全体から選んでしまうので、合うもの無しとして答える
    if (!parseFilter(query, undefined).q) {
      return toolResult([], `No image matched "${query}". Try another word (English works best), or call get_lgtm_image without a query.`);
    }
    const limit = args.limit ?? 5;
    if (typeof limit !== "number" || !Number.isInteger(limit) || limit < 1 || limit > 10) {
      return invalid("limit must be an integer from 1 to 10");
    }
    const found = await deps.find({ query, caption: caption as string | undefined, limit });
    if (found.length === 0) {
      return toolResult(
        [],
        `No image matched "${query}"${caption ? ` with caption ${String(caption)}` : ""}. Try another word (English works best), or call get_lgtm_image without a query.`,
      );
    }
    const lines = found.map((img, i) => `${i + 1}. ${img.credit?.title ?? img.caption}\n${img.markdown}`);
    return toolResult(found, `Found ${found.length} image(s). Paste one markdown as is:\n\n${lines.join("\n\n")}`);
  }
  return invalid(`Unknown tool: ${String(name)}`);
}

function toolResult(found: PublicImage[], text: string): Outcome {
  return {
    ok: {
      content: [{ type: "text", text }],
      structuredContent: {
        images: found.map((img) => ({
          id: img.id,
          caption: img.caption,
          markdown: img.markdown,
          imageUrl: img.imageUrl,
          pageUrl: img.pageUrl,
          title: img.credit?.title ?? null,
          // credit は API と同じオブジェクトにそろえる（同じ名前で形が違い、両方を使うボットが別々に読んでいた。第2期 V15）。
          // 前の「作者, ライセンス」の文字列は creditText に移した
          credit: img.credit,
          creditText: img.credit ? [img.credit.creator, img.credit.license].filter(Boolean).join(", ") || null : null,
          uploader: img.uploader,
        })),
      },
      isError: false,
    },
  };
}

function toolError(text: string): Outcome {
  return { ok: { content: [{ type: "text", text }], isError: true } };
}

function invalid(message: string): Outcome {
  return { error: { code: INVALID_PARAMS, message } };
}

// 新しい版で必須のヘッダー（MCP-Protocol-Version・Mcp-Method・Mcp-Name）を本文と突き合わせる
function checkHeaders(header: (n: string) => string | null, version: string, method: string, params: Json): string | null {
  const v = header("mcp-protocol-version");
  if (v !== version) return v ? `MCP-Protocol-Version '${v}' does not match body '${version}'` : "MCP-Protocol-Version is missing";
  const m = header("mcp-method");
  if (m !== method) return m ? `Mcp-Method '${m}' does not match body '${method}'` : "Mcp-Method is missing";
  if (method === "tools/call" || method === "prompts/get" || method === "resources/read") {
    const expected = method === "resources/read" ? params.uri : params.name;
    const raw = header("mcp-name");
    if (raw === null) return "Mcp-Name is missing";
    const name = decodeHeaderValue(raw);
    if (name !== expected) return `Mcp-Name does not match body`;
  }
  return null;
}

function decodeHeaderValue(raw: string): string | null {
  const m = /^=\?base64\?(.*)\?=$/.exec(raw);
  if (!m) return raw;
  try {
    return new TextDecoder().decode(Uint8Array.from(atob(m[1]), (c) => c.charCodeAt(0)));
  } catch {
    return null;
  }
}

// undefined: 指定なし / false: 不正 / string: 前後の空白を除いた値
function optionalString(v: unknown, max: number): string | undefined | false {
  if (v === undefined || v === null) return undefined;
  if (typeof v !== "string") return false;
  const s = v.trim();
  if (s.length > max) return false;
  return s || undefined;
}

function rpcError(id: RpcId, code: number, message: string, data?: unknown) {
  return { jsonrpc: "2.0", id, error: data === undefined ? { code, message } : { code, message, data } };
}

function isObject(v: unknown): v is Json {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
