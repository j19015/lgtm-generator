// MCP のツールと /ai の見本が使う画像の検索（src/mcp.ts の SearchDeps）。公開中の画像だけを返す。
//
// 呼ぶたびに D1 で ORDER BY RANDOM() や LIKE '%…%' をすると、索引が使えず公開中の行をすべて読む。
// AI がくり返し呼ぶと D1 の無料枠（1日500万行の読み取り）を使い切り、サイト全体が止まりかねない。
// そこで、公開中の画像の一覧を Worker のメモリに5分だけ持ち、選ぶのと絞り込むのは JS で行う。
// D1 を読むのは、1つの Worker のインスタンスにつき5分に1回だけになる
import { images } from "@schema";
import { db, desc, eq } from "void/db";
import type { SearchDeps } from "./mcp";
import { present } from "./present";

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
      const q = query?.toLowerCase();
      const rows = (await publishedRows()).filter(
        (r) => (!caption || r.caption === caption) && (!q || (r.sourceTitle ?? "").toLowerCase().includes(q)),
      );
      return pickRandom(rows, limit).map((r) => present(r, origin));
    },
  };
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
