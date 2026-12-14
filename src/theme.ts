// 画面の色（ライト・ダーク）の選択。サーバーとブラウザの両方から使う。
// 選ばないあいだ（system）は OS の設定に合わせる。選んだときだけ Cookie に残す
export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];
export const THEME_COOKIE = "theme";

export function isTheme(v: unknown): v is Theme {
  return typeof v === "string" && (THEMES as readonly string[]).includes(v);
}

// Cookie の文字列から選択を読む。無い・壊れているときは system
export function themeFromCookie(cookie: string | null | undefined): Theme {
  const m = /(?:^|;\s*)theme=([a-z]+)/.exec(cookie ?? "");
  return m && isTheme(m[1]) ? m[1] : "system";
}
