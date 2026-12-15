// 画像の詳細へ、ギャラリーの一覧から移ったか。詳細の「← ギャラリー」を履歴の「戻る」にして、
// 絞り込みと見ていた位置をそのまま返すために使う（共有されたリンクから来た人は、戻るとサイトの外に出てしまう）。
// 一覧で押した詳細のパスを覚え、そのパスを開いたときだけ一覧の URL を返す（別のタブで開いた・ほかの画像へ移った、では使わない）。
// リンクの href にも一覧の URL（並び順・絞り込み）を入れ、Cmd+クリックで開いても同じ一覧に戻れるようにする（第2期 H19）
let target: { path: string; from: string } | null = null;

export function markFromGallery(path: string) {
  target = { path, from: location.pathname + location.search };
}

// 読んだら消す（次の詳細ページに持ち越さない）
export function takeFromGallery(path: string): string | null {
  const hit = target?.path === path ? target.from : null;
  target = null;
  return hit;
}
