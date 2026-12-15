// 画像の出どころで絞る指定（公開 API の ?source=）。
// commons: Wikimedia Commons の写真（サーバーでライセンスを確かめたもの）だけにし、利用者の投稿を混ぜない。
// 社内で使う GitHub Action などのため（docs/devlog/2026-12-15/activation-personas.md）。
// 投稿だけ（upload）は作らない。投稿は少ないので、rowid の位置から探す方法（src/sample.ts）だと、投稿に当たるまで多くの行を読むため
export const SOURCES = { commons: "wikimedia" } as const;
export type SourceName = keyof typeof SOURCES;

export function parseSource(v: string | undefined | null): SourceName | null {
  return v === "commons" ? v : null;
}
