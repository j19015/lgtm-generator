// ギャラリーの並び順。新着・よく使われている・シャッフルの3つ
import { images } from "@schema";
import { desc, sql } from "void/db";
import { GALLERY_DEFAULT_SORT } from "./gallery-sort";

export type Sort = "new" | "popular" | "random";

// 2^31 - 1（素数）。シャッフルの並びはこの剰余で作る
const PRIME = 2147483647;

export function parseSort(value: string | undefined): Sort {
  return value === "popular" || value === "random" ? value : "new";
}

// ギャラリーの画面（/ と /en）の並び順。何も指定がなければ GALLERY_DEFAULT_SORT（src/gallery-sort.ts）
export function parseGallerySort(value: string | undefined): Sort {
  return value === "new" || value === "random" ? value : GALLERY_DEFAULT_SORT;
}

// シャッフルの種。1〜PRIME-1 の整数。無いか不正なら新しく作る
export function parseSeed(value: string | undefined): number {
  const n = Number.parseInt(value ?? "", 10);
  if (Number.isSafeInteger(n) && n > 0 && n < PRIME) return n;
  return newSeed();
}

export function newSeed(): number {
  return 1 + Math.floor(Math.random() * (PRIME - 1));
}

// シャッフルは RANDOM() でなく種から決まる並びにする。
// 「もっと見る」で次のページを読んでも、同じ画像が二度出たり抜けたりしないように。
// rowid と種を素数の剰余で2回2乗して混ぜる（値は 2^62 未満に収まる）。
// 値がたまたま重なっても id で順番が決まるので、並びは種ごとに1通りになる
export function orderFor(sort: Sort, seed: number) {
  if (sort === "popular") return [desc(images.copyCount), desc(images.createdAt)];
  if (sort === "random") {
    const h1 = sql`((${images}.rowid * 2654435 + ${seed}) % ${PRIME})`;
    const h2 = sql`((${h1} * ${h1} + ${seed}) % ${PRIME})`;
    const h3 = sql`((${h2} * ${h2} + 48271) % ${PRIME})`;
    return [h3, images.id];
  }
  return [desc(images.createdAt)];
}
