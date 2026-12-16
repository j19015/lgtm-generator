import { isTag } from "./tags";

// ギャラリーの画面（/ と /en、/tags/:tag）で、並び順の指定が無いときの並び。画面（.tsx）からも読むので、DB のものを import しない。
// 新着は自動で集めた写真がそのまま並ぶので、初めて来た人の 1 画面目には向かない。使われてきた画像を先に見せる。
// API（/api/images）の既定は拡張などが使うので「新着」のまま変えない
export const GALLERY_DEFAULT_SORT = "popular" as const;

// タグごとのページ（/tags/cat）。検索の入り口にするため、タグはクエリ（?tag=cat）でなくパスに置く。
// 参考: Qiita の /tags/:tag、Zenn・GitHub の /topics/:topic、GIPHY の /explore/:term（どれも 1 語 1 ページで検索に出す）
export function tagPagePath<T extends string>(tag: T): `/tags/${T}` {
  return `/tags/${tag}`;
}

// ギャラリーの画面のパスか（トップと、タグごとのページ。日本語と英語）
export function isGalleryPath(path: string): boolean {
  if (path === "/" || path === "/en") return true;
  const m = path.match(/^(?:\/en)?\/tags\/([a-z-]+)$/);
  return m !== null && isTag(m[1]);
}
