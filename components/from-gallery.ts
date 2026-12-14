// 画像の詳細へ、ギャラリーの一覧から移ったか。詳細の「← ギャラリー」を履歴の「戻る」にして、
// 絞り込みと見ていた位置をそのまま返すために使う（共有されたリンクから来た人は、戻るとサイトの外に出てしまう）。
// 一覧で押した詳細のパスを覚え、そのパスを開いたときだけ true を返す（別のタブで開いた・ほかの画像へ移った、では使わない）
let target: string | null = null;

export function markFromGallery(path: string) {
  target = path;
}

// 読んだら消す（次の詳細ページに持ち越さない）
export function takeFromGallery(path: string): boolean {
  const hit = target === path;
  target = null;
  return hit;
}
