// 画面の色（自動・ライト・ダーク）を <html data-theme> に反映する。ピッカーと設定の画面で使う。
// 自動のときは属性を外し、CSS の prefers-color-scheme（OS の設定）に任せる
import { getSettings } from "./store.js";

export const THEMES = ["system", "light", "dark"];

export function applyTheme(theme, { remember = true } = {}) {
  const root = document.documentElement;
  if (theme === "light" || theme === "dark") root.dataset.theme = theme;
  else delete root.dataset.theme;
  // 次に開いたとき lib/theme-boot.js が最初の描画の前に使えるよう写しておく
  if (remember) {
    try {
      localStorage.setItem("theme", theme === "light" || theme === "dark" ? theme : "system");
    } catch {}
  }
}

// override: GitHub の中で開くときに content/github.js が決めて渡す色（設定と GitHub の画面の色を合わせたもの）
export async function initTheme(override) {
  if (override === "light" || override === "dark") return applyTheme(override, { remember: false });
  applyTheme((await getSettings()).theme);
}
