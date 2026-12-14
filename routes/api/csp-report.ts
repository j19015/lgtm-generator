// POST /api/csp-report  ブラウザが送る CSP 違反の報告（middleware/01.security.ts の Report-Only）。
// 保存はせず、Workers のログ（Observability）に1行だけ残す。IP や Cookie は書かない。
// 回数は /api/ の書き込みと同じ決まりで数える（src/limits.ts）。
// 形は2通り: 古い report-uri（application/csp-report、{ "csp-report": {...} }）と、
// Reporting API（application/reports+json、[{ type: "csp-violation", body: {...} }]）
import { defineHandler } from "void";
import { siteUrl } from "../../src/site";

// 報告は小さい。大きな本文で CPU を使わせない
const MAX_BYTES = 16 * 1024;
// 1回の報告から書く件数（まとめて届く Reporting API 用）
const MAX_ITEMS = 5;

type Violation = Record<string, unknown>;

export const POST = defineHandler(async (c) => {
  const done = () => c.body(null, 204, { "Cache-Control": "no-store" });
  // 大きいと分かっているものは読まない。長さの無いものも、MAX_BYTES で読むのをやめる
  if (Number(c.req.header("Content-Length") ?? "0") > MAX_BYTES) return done();
  const text = await readCapped(c.req.raw.body, MAX_BYTES);
  if (!text) return done();
  // このサイトのページからの報告だけを書く（ほかから送り付けられたものでログを埋めさせない）
  const host = hostOf(siteUrl(new URL(c.req.url).origin));
  for (const v of violations(text).slice(0, MAX_ITEMS)) {
    const s = summarize(v);
    if (s.host !== host && s.host !== new URL(c.req.url).host) continue;
    console.warn("[csp]", JSON.stringify({ ...s, host: undefined }));
  }
  return done();
});

async function readCapped(body: ReadableStream<Uint8Array> | null, max: number): Promise<string> {
  if (!body) return "";
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > max) {
        await reader.cancel().catch(() => {});
        return "";
      }
      chunks.push(value);
    }
  } catch {
    return "";
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const ch of chunks) {
    all.set(ch, at);
    at += ch.byteLength;
  }
  return new TextDecoder().decode(all);
}

function hostOf(u: string): string {
  try {
    return new URL(u).host;
  } catch {
    return "";
  }
}

function violations(text: string): Violation[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return [];
  }
  if (Array.isArray(data)) {
    return data
      .filter((r): r is { type: unknown; body: Violation } => !!r && typeof r === "object" && (r as { type?: unknown }).type === "csp-violation")
      .map((r) => r.body)
      .filter((b) => !!b && typeof b === "object");
  }
  const old = (data as { "csp-report"?: unknown } | null)?.["csp-report"];
  return old && typeof old === "object" ? [old as Violation] : [];
}

// 必要なところだけを短くして書く。ページの URL はクエリ（検索語など）を落とす
function summarize(v: Violation) {
  const pick = (...keys: string[]) => {
    for (const k of keys) if (typeof v[k] === "string") return v[k] as string;
    return "";
  };
  const document = pick("documentURL", "document-uri");
  return {
    host: hostOf(document),
    directive: pick("effectiveDirective", "effective-directive", "violated-directive").slice(0, 60),
    blocked: origin(pick("blockedURL", "blocked-uri")),
    page: path(document),
    source: origin(pick("sourceFile", "source-file")),
    line: typeof v.lineNumber === "number" ? v.lineNumber : typeof v["line-number"] === "number" ? v["line-number"] : undefined,
    sample: pick("sample", "script-sample").slice(0, 40),
  };
}

// 読み込もうとした先は、オリジンまで（inline・eval などのキーワードはそのまま）
function origin(u: string): string {
  try {
    return new URL(u).origin;
  } catch {
    return u.slice(0, 40);
  }
}

function path(u: string): string {
  try {
    return new URL(u).pathname.slice(0, 80);
  } catch {
    return "";
  }
}
