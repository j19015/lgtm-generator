// 画面の言語（日本語と英語）。英語のページは /en から始まる URL に置き、言語は URL で決める。
// Google の多言語サイトの案内（言語ごとに別の URL、hreflang、ほかの言語へのリンク、自動で転送しない）と、
// GitHub Docs（/en/・/ja/）・GitLab Docs（/ja-jp/）・Cloudflare Docs（/ja-jp/）の作りにならった。
// 日本語は今までの URL のまま。どのページに英語版があるかは src/locale.ts
import { useLinkStatus } from "@void/react";
import { LANG_HEADER, type Lang, localePath } from "../src/locale";

export type { Lang };
export { localePath };

// いまのページの言語
export function useLang(): Lang {
  // /en だけのページは無いので型付きのルートに無い。比べるのは文字列だけなので型を合わせる
  return useLinkStatus("/en" as "/", { activeMatch: "prefix" }).active ? "en" : "ja";
}

// 日本語と英語の2つを並べて書き、いまの言語の方を返す。文言をページの中の同じ場所に置いておけるので、片方だけ直し忘れにくい
export function useT(): <T>(ja: T, en: T) => T {
  const lang = useLang();
  return (ja, en) => (lang === "en" ? en : ja);
}

// フックの外（クリックの後の通知など）で使う言語。レイアウトが <html lang> をいまのページの言語に合わせている
export function pageLang(): Lang {
  return typeof document !== "undefined" && document.documentElement.lang === "en" ? "en" : "ja";
}

// pageLang() で選ぶ版。tr("日本語", "English")
export function tr<T>(ja: T, en: T): T {
  return pageLang() === "en" ? en : ja;
}

// API に付けるヘッダー。失敗の文をいまのページの言語で返してもらう
export function langHeaders(): Record<string, string> {
  return { [LANG_HEADER]: pageLang() };
}
