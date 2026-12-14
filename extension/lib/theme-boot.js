// 最初の描画の前に画面の色を決める（通常の script として <head> で読む）。
// 設定は chrome.storage にあるが読むのが非同期なので、lib/theme.js が localStorage にも写しておく。
// GitHub の中では github.js が渡す ?scheme= を優先する
(() => {
  const scheme = new URLSearchParams(location.search).get("scheme");
  let theme = scheme;
  if (theme !== "light" && theme !== "dark") {
    try {
      theme = localStorage.getItem("theme");
    } catch {}
  }
  if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
})();
