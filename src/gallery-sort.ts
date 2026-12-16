// ギャラリーの画面（/ と /en）で、並び順の指定が無いときの並び。画面（.tsx）からも読むので、DB のものを import しない。
// 新着は自動で集めた写真がそのまま並ぶので、初めて来た人の 1 画面目には向かない。使われてきた画像を先に見せる。
// API（/api/images）の既定は拡張などが使うので「新着」のまま変えない
export const GALLERY_DEFAULT_SORT = "popular" as const;
