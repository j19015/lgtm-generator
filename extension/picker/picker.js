// 画像を選ぶ画面。ツールバーのポップアップと、GitHub のコメント欄の横（?embed=1）で同じものを使う。
//   ポップアップ: 押すと Markdown をコピーする
//   GitHub の中: 押すとコメント欄に貼る（content/github.js が受け取って入れる）
import { countCopy, listImages, urlsOf } from "../lib/api.js";
import { ORIGIN } from "../lib/config.js";
import { getFavorites, getRecent, pushRecent, toggleFavorite } from "../lib/store.js";
import { initTheme } from "../lib/theme.js";

const params = new URLSearchParams(location.search);
const mode = params.has("embed") ? "embed" : params.has("window") ? "window" : "popup";
document.documentElement.classList.add(`is-${mode}`);
// GitHub の中では、github.js が GitHub の画面の色に合わせて決めた色（scheme）を使う
initTheme(mode === "embed" ? params.get("scheme") : null);

const $ = (id) => document.getElementById(id);
const grid = $("grid");
const more = $("more");
const empty = $("empty");
const bar = $("bar");

const state = { tab: "random", seed: newSeed(), page: 1, loading: false, favorites: new Set() };

init();

async function init() {
  $("site").href = ORIGIN;
  $("settings").addEventListener("click", (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });
  $("reshuffle").addEventListener("click", () => {
    state.seed = newSeed();
    load(true);
  });
  more.addEventListener("click", () => load(false));
  for (const btn of document.querySelectorAll("[data-tab]")) {
    btn.addEventListener("click", () => selectTab(btn.dataset.tab));
  }
  document.querySelector(".tabs").addEventListener("keydown", onTabKey);

  if (mode === "embed") {
    const close = document.querySelector(".close");
    close.hidden = false;
    close.addEventListener("click", () => tellParent({ type: "close" }));
    document.addEventListener("keydown", (e) => e.key === "Escape" && tellParent({ type: "close" }));
  }

  await renderHint();
  state.favorites = new Set((await getFavorites()).map((f) => f.id));
  const { lastTab } = await chrome.storage.local.get("lastTab");
  selectTab(lastTab || "random");
}

function selectTab(tab) {
  state.tab = tab;
  for (const btn of document.querySelectorAll("[data-tab]")) {
    const on = btn.dataset.tab === tab;
    btn.setAttribute("aria-selected", String(on));
    btn.tabIndex = on ? 0 : -1;
  }
  chrome.storage.local.set({ lastTab: tab });
  load(true);
}

// 左右の矢印でタブを移る
function onTabKey(e) {
  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
  const tabs = [...document.querySelectorAll("[data-tab]")];
  const i = tabs.findIndex((t) => t.dataset.tab === state.tab);
  const next = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
  next.focus();
  selectTab(next.dataset.tab);
}

async function load(reset) {
  if (state.loading) return;
  state.loading = true;
  if (reset) {
    state.page = 1;
    grid.replaceChildren(...Array.from({ length: 6 }, () => el("li", { className: "skeleton" })));
    $("body").scrollTop = 0;
  }
  empty.hidden = true;
  more.hidden = true;
  bar.hidden = state.tab !== "random";
  $("bar-text").textContent = "押すと" + (mode === "embed" ? "コメント欄に貼ります" : "コピーします");

  try {
    let items;
    let nextPage = null;
    if (state.tab === "favorites") items = await getFavorites();
    else if (state.tab === "recent") items = await getRecent();
    else {
      const res = await listImages({ sort: state.tab, seed: state.seed, page: state.page });
      items = res.images;
      nextPage = res.nextPage;
    }
    if (reset) grid.replaceChildren();
    grid.append(...items.map(tile));
    if (nextPage) state.page = nextPage;
    more.hidden = !nextPage;
    if (reset && items.length === 0) showEmpty(emptyText());
  } catch {
    if (reset) grid.replaceChildren();
    showEmpty("画像を読み込めませんでした。通信を確かめて、もう一度開いてください");
  } finally {
    state.loading = false;
  }
}

function emptyText() {
  if (state.tab === "favorites") return "画像の右上の ☆ を押すと、ここと右クリックのメニューに出ます";
  if (state.tab === "recent") return "使った画像がここに並びます";
  return "まだ画像がありません";
}

function showEmpty(text) {
  empty.textContent = text;
  empty.hidden = false;
}

function tile(item) {
  const { imageUrl } = urlsOf(item);
  const li = el("li", { className: "tile" });
  const hit = el("button", { type: "button", className: "tile__hit", title: item.title || item.caption });
  hit.setAttribute("aria-label", `${item.title || item.caption} を${mode === "embed" ? "貼る" : "コピー"}`);
  const img = el("img", { src: imageUrl, alt: "", loading: "lazy", decoding: "async" });
  hit.append(img);
  hit.addEventListener("click", () => use(item, li));

  const star = el("button", { type: "button", className: "tile__star" });
  setStar(star, state.favorites.has(item.id));
  star.innerHTML +=
    '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>';
  star.addEventListener("click", async () => {
    const on = await toggleFavorite(item);
    if (on) state.favorites.add(item.id);
    else state.favorites.delete(item.id);
    setStar(star, on);
    toast(on ? "お気に入りに入れました。右クリックのメニューからも使えます" : "お気に入りから外しました");
    if (!on && state.tab === "favorites") li.remove();
  });

  li.append(hit, star);
  return li;
}

function setStar(star, on) {
  star.setAttribute("aria-pressed", String(on));
  star.setAttribute("aria-label", on ? "お気に入りから外す" : "お気に入りに入れる");
}

async function use(item, li) {
  const { markdown } = urlsOf(item);
  if (mode === "embed") {
    tellParent({ type: "pick", markdown });
  } else {
    try {
      await navigator.clipboard.writeText(markdown);
    } catch {
      toast("コピーできませんでした");
      return;
    }
    li.classList.add("is-done");
    setTimeout(() => li.classList.remove("is-done"), 1200);
    toast("コピーしました。PR のコメント欄に貼ってください");
  }
  countCopy(item.id);
  await pushRecent(item);
}

function tellParent(msg) {
  window.parent.postMessage({ source: "lgtm-picker", ...msg }, "https://github.com");
}

async function renderHint() {
  const commands = await chrome.commands.getAll();
  const key = commands.find((c) => c.name === "insert-random")?.shortcut;
  const hint = $("hint");
  if (mode === "embed") {
    hint.textContent = "Esc で閉じる";
  } else if (key) {
    hint.innerHTML = `入力欄で <kbd>${escapeHtml(key)}</kbd> を押すと、おまかせで直接貼れます`;
  } else {
    hint.textContent = "入力欄で右クリック →「LGTM」からも貼れます";
  }
}

let toastTimer;
function toast(text) {
  const t = $("toast");
  t.textContent = text;
  t.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("is-on"), 1800);
}

function newSeed() {
  return Math.floor(Math.random() * 2_000_000_000) + 1;
}

function el(tag, props) {
  return Object.assign(document.createElement(tag), props);
}

function escapeHtml(s) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}

