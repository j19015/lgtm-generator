// MCP のツールと /docs/mcp の見本が使う画像の検索（src/mcp.ts の SearchDeps）。公開中の画像だけを返す。
//
// 呼ぶたびに D1 で ORDER BY RANDOM() や LIKE '%…%' をすると、索引が使えず公開中の行をすべて読む。
// AI がくり返し呼ぶと D1 の無料枠（1日500万行の読み取り）を使い切り、サイト全体が止まりかねない。
// そこで、公開中の画像の一覧を Worker のメモリに5分だけ持ち、選ぶのと絞り込むのは JS で行う。
// D1 を読むのは、1つの Worker のインスタンスにつき5分に1回だけになる。
// そのかわり、非公開にした画像も最大5分は返りうる。また探すのは新しい順に POOL_SIZE 枚までで、
// それを超えたらギャラリー（SQL ですべてを探す）と結果がずれる。そのときは一覧の持ち方を見直す
import { images } from "@schema";
import { db, desc, eq } from "void/db";
import { CAPTION_GROUPS, isCaptionGroup } from "./captions";
import { altsFor, foldAccents, MAX_TERMS, parseFilter, SEPARATORS } from "./filter";
import type { SearchDeps } from "./mcp";
import { present } from "./present";
import { tagForTerm } from "./tags";

type Row = typeof images.$inferSelect;

const TTL_MS = 5 * 60 * 1000;
// 一覧に持つ上限。新しい順にこの枚数まで
const POOL_SIZE = 2000;

let pool: { rows: Row[]; at: number } | null = null;
let loading: Promise<Row[]> | null = null;

async function publishedRows(): Promise<Row[]> {
  if (pool && Date.now() - pool.at < TTL_MS) return pool.rows;
  loading ??= db
    .select()
    .from(images)
    .where(eq(images.status, "published"))
    .orderBy(desc(images.createdAt))
    .limit(POOL_SIZE)
    .then((rows) => {
      pool = { rows, at: Date.now() };
      return rows;
    })
    .finally(() => {
      loading = null;
    });
  return loading;
}

export function imageSearch(origin: string): SearchDeps {
  return {
    async find({ query, caption, limit }) {
      // 言葉の扱いはギャラリーと /api/images の q・caption と同じにする（src/filter.ts・src/gallery.ts）
      const f = parseFilter(query, caption);
      const terms = f.q ? [...new Set(f.q.split(" "))].slice(0, MAX_TERMS) : [];
      const captions: readonly string[] | null = isCaptionGroup(f.caption) ? CAPTION_GROUPS[f.caption].captions : null;
      const rows = (await publishedRows()).filter((r) => {
        if (captions && !captions.includes(r.caption)) return false;
        if (terms.length === 0) return true;
        const hay = haystack(r);
        return terms.every((t) => termMatches(hay, t) || tagMatches(r, t));
      });
      return pickRandom(rows, limit).map((r) => present(r, origin));
    },
  };
}

const SEPARATOR_RE = new RegExp(`[${SEPARATORS.map((c) => `\\${c}`).join("")}]`, "g");

// src/gallery.ts の HAYSTACK と同じ。作品名・作者・投稿者・文字をつなぎ、小文字にして記号を空白にする
// DB の生成列（images.search_text）があればそれを使い、SQL と JS で比べる文字がずれないようにする
function haystack(r: Row): string {
  if (r.searchText) return r.searchText;
  const s = [r.sourceTitle, r.sourceCreator, r.uploaderName, r.caption].map((v) => v ?? "").join(" ");
  return ` ${foldAccents(s.replace(SEPARATOR_RE, " ")).replace(/[A-Z]/g, (c) => c.toLowerCase())} `;
}

// 英数字の語は語の頭から、日本語などは部分一致。よく使う日本語は英語にも広げる。
// SQLite の LIKE は ASCII の大文字と小文字を区別しないので、ここでも ASCII だけ小文字にそろえて比べる
function termMatches(hay: string, typed: string): boolean {
  const term = foldAccents(typed);
  const words = altsFor(term).flatMap((alt, i) => (i > 0 && /^[a-z ]+$/i.test(alt) ? [alt, `${alt}s`] : [alt]));
  return words.some((alt, i) => {
    const a = alt.replace(/[A-Z]/g, (c) => c.toLowerCase());
    // 広げた言葉（2つ目から）は語の終わりまで比べる（src/gallery.ts と同じ）
    return /^[\x20-\x7e]+$/.test(a) ? hay.includes(i === 0 ? ` ${a}` : ` ${a} `) : hay.includes(a);
  });
}

// 言葉がタグの名前（猫・cat など）で、その画像にタグが付いているか（src/gallery.ts の termMatches と同じ）
function tagMatches(r: Row, typed: string): boolean {
  const tag = tagForTerm(foldAccents(typed));
  return !!tag && !!r.tags?.includes(` ${tag} `);
}

// 重ならないように limit 枚を選ぶ（部分的なフィッシャー–イェーツ）
function pickRandom<T>(items: T[], limit: number): T[] {
  const a = items.slice();
  const n = Math.min(limit, a.length);
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(Math.random() * (a.length - i));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}
