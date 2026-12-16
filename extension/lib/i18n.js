// 拡張の文言。_locales/<言語>/messages.json から、ブラウザの言語に合うものを読む（日本語と英語。ほかは既定の日本語）
// t("tabRandom")、t("tilePaste", [title])
export function t(key, subs) {
  return chrome.i18n.getMessage(key, subs) || key;
}

// サイトのページの URL（英語のブラウザでは /en の英語版）。path は日本語の URL（"/"、"/extension?installed=1"）
export function sitePath(origin, path) {
  if (chrome.i18n.getMessage("siteLang") !== "en") return origin + path;
  return origin + (path === "/" ? "/en" : `/en${path}`);
}

// HTML の data-i18n（中身）・data-i18n-label（aria-label）を、いまの言語の文言にする。<html lang> も合わせる
export function localize(root = document) {
  document.documentElement.lang = chrome.i18n.getMessage("siteLang") || "ja";
  for (const el of root.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll("[data-i18n-label]")) el.setAttribute("aria-label", t(el.dataset.i18nLabel));
}
