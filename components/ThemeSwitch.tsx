import { useSyncExternalStore } from "react";
import { THEME_COOKIE, type Theme } from "../src/theme";
import "./theme-switch.css";

// フッターに置く、画面の色の切り替え（自動・ライト・ダーク）。
// サーバーが <html data-theme> を入れて返すので、ここはその値を読んで書き換えるだけ
const LABELS: Record<Theme, string> = { system: "自動", light: "ライト", dark: "ダーク" };

function current(): Theme {
  const t = document.documentElement.dataset.theme;
  return t === "light" || t === "dark" ? t : "system";
}

const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function apply(theme: Theme) {
  const root = document.documentElement;
  if (theme === "system") {
    delete root.dataset.theme;
    // 自動に戻したら Cookie も消す
    document.cookie = `${THEME_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  } else {
    root.dataset.theme = theme;
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${THEME_COOKIE}=${theme}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  }
  for (const fn of listeners) fn();
}

export function ThemeSwitch() {
  // サーバーでは選択を知らない扱いにし、表示後にブラウザの値へそろえる（ハイドレーションの食い違いを避ける）。
  // 見た目の「選ばれている」は CSS が <html data-theme> から描くので、読み込み直後や JS が無いときも正しく出る
  const theme = useSyncExternalStore(subscribe, current, () => "system" as Theme);
  return (
    <fieldset className="theme-switch">
      <legend className="theme-switch__legend">画面の色</legend>
      {(Object.keys(LABELS) as Theme[]).map((t) => (
        <label key={t} className="theme-switch__item" data-value={t}>
          <input type="radio" name="theme" value={t} checked={theme === t} onChange={() => apply(t)} />
          <span>{LABELS[t]}</span>
        </label>
      ))}
    </fieldset>
  );
}
