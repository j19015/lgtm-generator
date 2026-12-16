// 公開してよい GET の応答を、Cloudflare のデータセンターのキャッシュ（Cache API）に置く。
// 当たれば D1・R2 を読まずに返せる（Workers のリクエスト数は減らないが、無料枠で先に尽きる
// D1 の読み取り行数・R2 の読み取り・CPU 時間を使わない）。
//
// - Cache API はデータセンターごとのキャッシュで、無料。workers.dev では何もしない（独自ドメインだけで効く）
// - キーは「ホスト＋パス＋決まったクエリ」。応答の中の URL がホストで変わるので、ホストはキーに含める
// - 余計なクエリを付けてキャッシュを外す読み方を防ぐため、使うクエリ以外は捨ててから引く
// - 保存するのは 200 で、Cache-Control が private / no-store でなく、Set-Cookie の無いものだけ
// - 隠した画像は forgetImage() でそのデータセンターの分を消す。ほかのデータセンターでも TTL（1日）で消える。
//   これは GitHub の camo（PR に貼った画像のキャッシュ）と同じ長さ
import { waitUntil } from "cloudflare:workers";
import { isTag } from "./tags";

type Rule = {
  // 当てはまるパス
  match: (path: string) => boolean;
  // キーに残すクエリ（それ以外は捨てる）
  query: readonly string[];
  // データセンターに置く秒数
  ttl: number;
  // キャッシュしない読み方（シャッフルで種が無いと毎回ちがう並びを返す、など）
  skip?: (q: URLSearchParams) => boolean;
  // 同じ中身になる書き方（page=01 と page=1 など）を1つのキーにまとめる。空文字はキーから外す
  normalize?: (name: string, value: string) => string;
};

// 一覧のクエリを、API（routes/api/images/index.ts）が読むのと同じ形にそろえる。
// 既定の値（sort=new、page=1）は外す。余計な書き方でキャッシュを外して D1 を読ませる手を減らすため
function normalizeListQuery(name: string, value: string): string {
  if (name === "sort") return value === "popular" || value === "random" ? value : "";
  if (name === "page") {
    const n = Math.min(500, Math.max(1, Number.parseInt(value, 10) || 1));
    return n === 1 ? "" : String(n);
  }
  if (name === "seed") {
    const n = Number.parseInt(value, 10);
    return Number.isSafeInteger(n) && n > 0 && n < 2147483647 ? String(n) : "";
  }
  if (name === "q") return value.replace(/\s+/g, " ").trim().slice(0, 60);
  // 知らないタグは API が無視するので、キーからも外す（?tag=<でたらめ> でキャッシュを外して D1 を読ませない）
  if (name === "tag") return isTag(value) ? value : "";
  return value;
}

const IMAGE_PATH = /^\/i\/[A-Za-z0-9_-]+(\.thumb)?\.webp$/;
const IMAGE_API_PATH = /^\/api\/images\/[A-Za-z0-9_-]+$/;

export const IMAGE_TTL = 86_400;

const RULES: readonly Rule[] = [
  // 画像の本体とサムネイル。中身は ID ごとに変わらない
  { match: (p) => IMAGE_PATH.test(p), query: [], ttl: IMAGE_TTL },
  // 一覧。新しい画像やコピー数の変化は 1 分おくれて出る
  {
    match: (p) => p === "/api/images",
    query: ["sort", "seed", "page", "q", "caption", "tag"],
    ttl: 60,
    skip: (q) => q.get("sort") === "random" && normalizeListQuery("seed", q.get("seed") ?? "") === "",
    normalize: normalizeListQuery,
  },
  // 1枚の情報（/api/images/random は毎回ちがうので含めない）
  { match: (p) => IMAGE_API_PATH.test(p) && p !== "/api/images/random", query: [], ttl: 300 },
  // 隠した画像が検索エンジンに長く渡らないよう、5分にとどめる
  { match: (p) => p === "/sitemap.xml", query: [], ttl: 300 },
  { match: (p) => p === "/robots.txt", query: [], ttl: 86_400 },
];

// 保存するときに、元の Cache-Control（ブラウザ向け）をここに退避しておき、返すときに戻す
const CLIENT_CC = "X-Lgtm-Client-Cache-Control";
// ハンドラーがルールより短く置きたいときに付ける秒数（確認前の限定公開の画像など）。外には出さない
export const EDGE_TTL_HEADER = "X-Lgtm-Edge-Ttl";

function ruleFor(url: URL): Rule | null {
  const rule = RULES.find((r) => r.match(url.pathname));
  if (!rule || rule.skip?.(url.searchParams)) return null;
  return rule;
}

// キーにする URL。クエリは決まったものだけを名前順に並べる
export function cacheKey(url: URL, rule: Pick<Rule, "query" | "normalize">): string {
  const q = new URLSearchParams();
  for (const name of [...rule.query].sort()) {
    const raw = url.searchParams.get(name);
    const v = raw === null ? "" : rule.normalize ? rule.normalize(name, raw) : raw;
    if (v !== "") q.set(name, v);
  }
  const s = q.toString();
  return `${url.origin}${url.pathname}${s ? `?${s}` : ""}`;
}

function cache(): Cache | null {
  return typeof caches === "undefined" ? null : (caches as unknown as { default: Cache }).default;
}

function storable(res: Response): boolean {
  if (res.status !== 200 || res.headers.has("Set-Cookie")) return false;
  const cc = (res.headers.get("Cache-Control") ?? "").toLowerCase();
  return !/(private|no-store|no-cache)/.test(cc);
}

function fromCache(hit: Response, req: Request): Response {
  const headers = new Headers(hit.headers);
  const cc = headers.get(CLIENT_CC);
  headers.delete(CLIENT_CC);
  if (cc) headers.set("Cache-Control", cc);
  else headers.delete("Cache-Control");
  headers.set("X-Edge-Cache", "HIT");
  const res = new Response(req.method === "HEAD" ? null : hit.body, { status: hit.status, headers });
  return notModified(res, req) ?? res;
}

function dropEdgeTtl(res: Response): void {
  if (!res.headers.has(EDGE_TTL_HEADER)) return;
  try {
    res.headers.delete(EDGE_TTL_HEADER);
  } catch {
    // 書き換えられない応答（fetch の結果など）はそのまま返す
  }
}

// GET/HEAD のときだけ使う。当たればその応答、外れなら render() を呼んで、置けるものは置いて返す
export async function withEdgeCache(req: Request, render: () => Promise<Response>): Promise<Response> {
  const store = cache();
  const url = new URL(req.url);
  const rule = req.method === "GET" || req.method === "HEAD" ? ruleFor(url) : null;
  if (!rule) return render();
  if (!store) {
    const res = await render();
    dropEdgeTtl(res);
    return notModified(res, req) ?? res;
  }

  const key = cacheKey(url, rule);
  const hit = await store.match(key).catch(() => undefined);
  if (hit) return fromCache(hit, req);

  const res = await render();
  const asked = Number.parseInt(res.headers.get(EDGE_TTL_HEADER) ?? "", 10);
  dropEdgeTtl(res);
  if (req.method === "GET" && storable(res)) {
    const ttl = asked > 0 ? Math.min(asked, rule.ttl) : rule.ttl;
    const headers = new Headers(res.headers);
    headers.delete(EDGE_TTL_HEADER);
    const cc = res.headers.get("Cache-Control");
    if (cc) headers.set(CLIENT_CC, cc);
    headers.set("Cache-Control", `public, max-age=${ttl}`);
    const copy = new Response(res.clone().body, { status: 200, headers });
    waitUntil(store.put(key, copy).catch((err) => console.error("[edge-cache] put failed", err)));
    try {
      res.headers.set("X-Edge-Cache", "MISS");
    } catch {
      // 書き換えられない応答（fetch の結果など）はそのまま返す
    }
  }
  return notModified(res, req) ?? res;
}

// 304 はここでまとめて返す。ハンドラーが 304 を返すと、外れたときに置ける 200 が無くなるため
// （routes/i/[file].ts は If-None-Match を見ずに、いつも 200 を返す）
function notModified(res: Response, req: Request): Response | null {
  const etag = res.headers.get("ETag");
  if (res.status !== 200 || !etag || req.headers.get("If-None-Match") !== etag) return null;
  return new Response(null, { status: 304, headers: res.headers });
}

// 画像を隠した・消したときに、このデータセンターに置いた画像（サムネイルも）と 1 枚の情報を消す
export async function forgetImage(id: string, origins: readonly string[]): Promise<void> {
  const store = cache();
  if (!store) return;
  const keys = [...new Set(origins.filter(Boolean))].flatMap((o) => [`${o}/i/${id}.webp`, `${o}/i/${id}.thumb.webp`, `${o}/api/images/${id}`]);
  const forget = () => Promise.all(keys.map((k) => store.delete(k).catch(() => false)));
  await forget();
  // 隠す直前に読み始めた配信が、あとから置き直すことがある。少し待ってもう一度消す
  waitUntil(new Promise((r) => setTimeout(r, 5_000)).then(forget));
}
