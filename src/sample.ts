// 公開中の画像から、全行を読まずに選ぶ。
// ORDER BY RANDOM() や種から作る並び（src/order.ts）は、公開中の全行を読んで並べ替えるので、
// D1 の読み取り行数が画像の枚数に比例して増える。ここでは rowid の位置を先に決めて、その近くだけを読む。
// 消した・隠した画像で rowid に穴があっても、次の公開中の行に進むだけなので、読む行は数行で済む
import { images, imageTags } from "@schema";
import { and, db, eq, notInArray, sql } from "void/db";
import { SOURCES, type SourceName } from "./source";
import type { Tag } from "./tags";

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

// タグの中から1枚（「猫だけおまかせ」用。?tag=cat）。
// rowid の位置から探す randomPublished だと、タグの付いた画像に当たるまで多くの行を読む（猫は全体の数%）。
// ランダムな ID から先の最初の1枚、という選び方も試したが、タグの枚数が少ない（猫は 17 枚）と ID の間隔の差がそのまま偏りになり、
// 7 枚で試すと半分が同じ1枚になった。そこで、タグの公開中の ID の一覧を Worker のメモリに5分だけ持ち、JS で均等に選ぶ。
// D1 を読むのは、一覧を作るとき（そのタグの枚数×2 行。image_tags の索引と images の主キー）と、選んだ1枚を読むときだけ（src/mcp-tools.ts と同じ考え）。
// そのかわり、非公開にした画像も最大5分は候補に残るので、読んだ行の status を確かめ、だめなら引き直す
const TAG_POOL_TTL_MS = 5 * 60 * 1000;
type TagPoolEntry = { id: string; source: string };
const tagPools = new Map<Tag, { rows: TagPoolEntry[]; at: number }>();
// 同じタグの一覧を同時に作り直さない（冷えた Worker に同時に来ても、D1 を読むのは1回）
const tagPoolLoading = new Map<Tag, Promise<TagPoolEntry[]>>();

async function tagPool(tag: Tag): Promise<TagPoolEntry[]> {
  const hit = tagPools.get(tag);
  if (hit && Date.now() - hit.at < TAG_POOL_TTL_MS) return hit.rows;
  let loading = tagPoolLoading.get(tag);
  if (!loading) {
    loading = db
      .select({ id: images.id, source: images.source })
      .from(imageTags)
      .innerJoin(images, eq(images.id, imageTags.imageId))
      .where(and(eq(imageTags.tag, tag), PUBLISHED))
      .all()
      .then((rows) => {
        tagPools.set(tag, { rows, at: Date.now() });
        return rows;
      })
      .finally(() => tagPoolLoading.delete(tag));
    tagPoolLoading.set(tag, loading);
  }
  return loading;
}

export async function randomPublishedInTag(
  tag: Tag,
  exclude: readonly string[] = [],
  source: SourceName | null = null,
  retried = false,
): Promise<Row | undefined> {
  const pool = await tagPool(tag);
  const all = pool.filter((r) => !source || r.source === SOURCES[source]);
  const skip = new Set(exclude);
  // 最近コピーした画像を外すと 1 枚も残らないときは、外さずに選ぶ
  const fresh = all.filter((r) => !skip.has(r.id));
  const candidates = (fresh.length ? fresh : all).slice();
  // 引いた画像が非公開になった・タグを外された（管理者が直した）なら、残りから引き直す（3 回まで）。
  // 読むときもタグを確かめる（一覧は最大5分古いので、外したタグの画像を返さないように）
  for (let i = 0; i < 3 && candidates.length; i++) {
    const [picked] = candidates.splice(Math.floor(Math.random() * candidates.length), 1);
    const hit = await db
      .select({ image: images })
      .from(images)
      .innerJoin(imageTags, and(eq(imageTags.imageId, images.id), eq(imageTags.tag, tag)))
      .where(and(eq(images.id, picked.id), PUBLISHED))
      .get();
    if (hit) return hit.image;
  }
  // 3 回とも外れたら一覧が古い。捨てて1回だけ作り直す（外す画像も戻す）
  if (retried || all.length === 0) return undefined;
  tagPools.delete(tag);
  return randomPublishedInTag(tag, [], source, true);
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
