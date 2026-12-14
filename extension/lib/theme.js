// 画面の色（自動・ライト・ダーク）を <html data-theme> に反映する。ピッカーと設定の画面で使う。
// 自動のときは属性を外し、CSS の prefers-color-scheme（OS の設定）に任せる
import { getSettings } from "./store.js";

export const THEMES = ["system", "light", "dark"];

export function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === "light" || theme === "dark") root.dataset.theme = theme;
  else delete root.dataset.theme;
}

// override: GitHub の中で開くときに content/github.js が決めて渡す色（設定と GitHub の画面の色を合わせたもの）
export async function initTheme(override) {
  if (override === "light" || override === "dark") return applyTheme(override);
  applyTheme((await getSettings()).theme);
}
