// 狭い画面（1 列）では仕上がりの枠が選ぶ一覧の下に積まれる。選んだら、そこまで動かして見せる。
// キーボードや読み上げで使う人も同じ所へ進めるよう、フォーカスも枠へ移す。横に並ぶ広い画面では何もしない
export function revealPanel(panel: HTMLElement | null) {
  if (!panel || !window.matchMedia("(max-width: 900px)").matches) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  panel.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  panel.focus({ preventScroll: true });
}
