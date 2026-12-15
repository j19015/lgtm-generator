import { useShared } from "@void/react";
import { type ReactNode, useEffect, useSyncExternalStore } from "react";
import { THEME_COOKIE, type Theme } from "../src/theme";
import { type Lang, useLang } from "./i18n";
import "./theme-switch.css";

// ヘッダーの右上に置く、画面の色の切り替え（自動・ライト・ダーク）。
// サーバーが <html data-theme> を入れて返すので、ここはその値を読んで書き換えるだけ。
// 見た目はアイコンだけの3つ（丸い枠の中、選んだものを塗りの円で示す）。名前は読み上げとホバー（title）で伝える
const LABELS: Record<Lang, Record<Theme, string>> = {
  ja: { system: "自動", light: "ライト", dark: "ダーク" },
  en: { system: "Auto", light: "Light", dark: "Dark" },
};
const ORDER: Theme[] = ["light", "dark", "system"];

// 線のアイコン（16px、線の太さ 1.5）。絵文字は使わない
const ICONS: Record<Theme, ReactNode> = {
  light: (
    <>
      <circle cx="8" cy="8" r="2.75" />
      <path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.06 1.06M11.54 11.54l1.06 1.06M3.4 12.6l1.06-1.06M11.54 4.46l1.06-1.06" />
    </>
  ),
  dark: <path d="M13.2 9.6A5.6 5.6 0 0 1 6.4 2.8a5.6 5.6 0 1 0 6.8 6.8z" />,
  system: (
    <>
      <rect x="1.75" y="2.75" width="12.5" height="8.5" rx="1.25" />
      <path d="M5.5 14h5M8 11.25V14" />
    </>
  ),
};

function current(): Theme {
  const t = document.documentElement.dataset.theme;
  return t === "light" || t === "dark" ? t : "system";
}

const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const BAR = { light: "#f4f2ec", dark: "#121211" };
const osDark = () => window.matchMedia("(prefers-color-scheme: dark)");

// スマホのブラウザのバーの色を、いま見えている画面の色にそろえる。
// サーバーは Cookie しか知らないので、「自動」で OS がダークのときはここで直す
function paintBar() {
  const t = current();
  const dark = t === "dark" || (t === "system" && osDark().matches);
  for (const m of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) m.content = dark ? BAR.dark : BAR.light;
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
  paintBar();
  for (const fn of listeners) fn();
}

export function ThemeSwitch() {
  // サーバーは Cookie から読んだ値（shared.theme）で描くので、JS が動く前の読み上げも選んだ値になる。
  // 見た目の「選ばれている」は CSS が <html data-theme> から描く
  const initial = useShared().theme ?? "system";
  const theme = useSyncExternalStore(subscribe, current, () => initial);
  const lang = useLang();
  const legend = lang === "en" ? "Theme" : "画面の色";
  useEffect(() => {
    paintBar();
    const mq = osDark();
    mq.addEventListener("change", paintBar);
    return () => mq.removeEventListener("change", paintBar);
  }, []);
  return (
    <fieldset className="theme-switch">
      <legend className="theme-switch__legend">{legend}</legend>
      {ORDER.map((t) => (
        <label key={t} className="theme-switch__item" data-value={t} title={`${legend}: ${LABELS[lang][t]}`}>
          <input type="radio" name="theme" value={t} checked={theme === t} onChange={() => apply(t)} aria-label={LABELS[lang][t]} />
          <span className="theme-switch__dot">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
              {ICONS[t]}
            </svg>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
