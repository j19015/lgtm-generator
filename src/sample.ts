// 公開中の画像から、全行を読まずに選ぶ。
// ORDER BY RANDOM() や種から作る並び（src/order.ts）は、公開中の全行を読んで並べ替えるので、
// D1 の読み取り行数が画像の枚数に比例して増える。ここでは rowid の位置を先に決めて、その近くだけを読む。
// 消した・隠した画像で rowid に穴があっても、次の公開中の行に進むだけなので、読む行は数行で済む
import { images } from "@schema";
import { and, db, notInArray, sql } from "void/db";
import { SOURCES, type SourceName } from "./source";

type Row = typeof images.$inferSelect;

const ROWID = sql`${images}.rowid`;
// status の前の「+」は、SQLite に status の索引を使わせないための書き方。
// 索引を使うと公開中の全行をたどってから rowid で絞るので、rowid の位置から読む意味がなくなる
const PUBLISHED = sql`+${images.status} = 'published'`;

// 1枚を選ぶ（「おまかせ」用）。rowid の範囲からランダムな位置を選び、そこから先で最初の公開中の1枚。
// 位置の後ろに公開中が無ければ先頭から探す。穴の後ろの画像が少し選ばれやすいが、用途には十分
// exclude: 選ばない ID（最近コピーした画像。続けて同じ画像を貼らないように、第2期 H13）。
// 外すと 1 枚も残らないときは、外さずに選び直す
// source: 出どころで絞る（?source=commons なら写真だけ）。status と同じく「+」を付けて索引を使わせない。
// images_source_caption（source, source_id, caption）の索引に乗ると、写真の全行を読んでから並べ替えてしまう
export async function randomPublished(exclude: readonly string[] = [], source: SourceName | null = null): Promise<Row | undefined> {
  // max(rowid) は単独の副問い合わせにすると1行で求まる（式の中に入れると全行を読む）
  const start = sql`abs(random()) % (SELECT max(rowid) FROM ${images}) + 1`;
  const notRecent = exclude.length ? notInArray(images.id, [...exclude]) : undefined;
  const fromSource = source ? sql`+${images.source} = ${SOURCES[source]}` : undefined;
  const pick = await db
    .select()
    .from(images)
    .where(and(PUBLISHED, notRecent, fromSource, sql`${ROWID} >= ${start}`))
    .orderBy(ROWID)
    .limit(1)
    .get();
  if (pick) return pick;
  const first = await db.select().from(images).where(and(PUBLISHED, notRecent, fromSource)).orderBy(ROWID).limit(1).get();
  return first ?? (exclude.length ? randomPublished([], source) : undefined);
}

// 決まった種から n 枚（詳細ページの「ほかの画像」用）。開くたびに変わらないよう、種から rowid の候補を作る。
// 候補は n の3倍。穴が多くて足りないときだけ、全行を並べる従来の方法に戻す
export async function sampleBySeed(seed: number, n: number, excludeId: string): Promise<Row[] | null> {
  const top = await db.select({ max: sql<number | null>`max(rowid)` }).from(images).get();
  const max = top?.max ?? 0;
  if (max <= 0) return [];
  const candidates = rowidsFor(seed, Math.min(max, n * 3), max);
  // 候補は自分で作った整数なので、そのまま SQL に書く（D1 の1文の値は100個までのため）
  const list = sql.raw(candidates.join(","));
  const rank = sql.raw(`CASE rowid ${candidates.map((r, i) => `WHEN ${r} THEN ${i}`).join(" ")} END`);
  const rows = await db
    .select()
    .from(images)
    .where(and(PUBLISHED, sql`+${images.id} != ${excludeId}`, sql`${ROWID} IN (${list})`))
    .orderBy(rank)
    .limit(n)
    .all();
  return rows.length < n ? null : rows;
}

// 1〜max の中から、種で決まる重ならない k 個。線形合同法で回す（k は小さいので重なりは捨てて引き直す）
export function rowidsFor(seed: number, k: number, max: number): number[] {
  const out = new Set<number>();
  let x = seed >>> 0 || 1;
  for (let i = 0; out.size < k && i < k * 20; i++) {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    out.add((x % max) + 1);
  }
  return [...out];
}
