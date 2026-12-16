// 画像を選ぶ画面。ツールバーのポップアップと、GitHub のコメント欄の横（?embed=1）で同じものを使う。
//   ポップアップ: 押すと Markdown をコピーする
//   GitHub の中: 押すとコメント欄に貼る（content/github.js が受け取って入れる）
import { countCopy, listImages, urlsOf } from "../lib/api.js";
import { dropCache, readCache, writeCache } from "../lib/cache.js";
import { ORIGIN } from "../lib/config.js";
import { localize, sitePath, t } from "../lib/i18n.js";
import { getFavorites, getRecent, getSettings, pushRecent, setSettings, toggleFavorite } from "../lib/store.js";
import { fillTagSelect, isTag } from "../lib/tags.js";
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

const state = {
  tab: "random",
  seed: newSeed(),
  page: 1,
  loading: false,
  favorites: new Set(),
  // 開いてから、スクロール・もっと見る・☆ を使ったか。使っていたら、裏で取り直した一覧に差し替えない
  touched: false,
  // 「並べ直す」ですぐ出せるよう、裏で用意しておくおまかせの次の並び（取得中の Promise）
  nextRandom: null,
  // 一覧を出した時刻。裏で取り直した一覧に差し替えてよいのは、出してから少しのあいだだけ
  shownAt: 0,
  // おまかせのタグ（設定の randomTag。null ならすべて）。おまかせのタブだけに効く
  tag: null,
};
// タブを切り替えるたびに増やす。古い読み込みの結果を、別のタブに出さないため
let showToken = 0;

localize();
init();

async function init() {
  $("site").href = sitePath(ORIGIN, "/");
  $("settings").addEventListener("click", (e) => {
    e.preventDefault();
    chrome.runtime.openOptionsPage();
  });
  $("reshuffle").addEventListener("click", () => show("random", { reshuffle: true }));
  more.addEventListener("click", () => {
    state.touched = true;
    load(false);
  });
  // 利用者が一覧を触ったら、裏で取り直した一覧に差し替えない（押そうとした画像が入れ替わらないように）。
  // scroll は scrollTop = 0 でも起きるので使わない
  const touch = () => (state.touched = true);
  for (const type of ["wheel", "touchmove", "pointerdown", "keydown"]) {
    $("body").addEventListener(type, touch, { passive: true });
  }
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
  state.tag = (await getSettings()).randomTag;
  const tagSelect = $("random-tag");
  fillTagSelect(tagSelect, state.tag);
  // 替えたら設定に残し（ボタン・ショートカット・右クリックも同じタグになる）、その場で並べ直す
  tagSelect.addEventListener("change", () => {
    state.tag = isTag(tagSelect.value) ? tagSelect.value : null;
    state.nextRandom = null;
    setSettings({ randomTag: state.tag });
    show("random", { reshuffle: true });
  });
  // 設定の画面など、ほかの所でタグを替えたら合わせる（開いたままの小さなウインドウや GitHub の中の画面のため）
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync" || !changes.settings) return;
    const next = isTag(changes.settings.newValue?.randomTag) ? changes.settings.newValue.randomTag : null;
    if (next === state.tag) return;
    state.tag = next;
    tagSelect.value = next ?? "";
    state.nextRandom = null;
    if (state.tab === "random") show("random", { reshuffle: true });
  });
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
  show(tab);
}

// ---- 一覧を出す ----
// 前回の結果（lib/cache.js）があれば読み込みを待たずに出し、裏で取り直す。
//   新着・人気: 取り直した一覧が前と違い、まだ触っていなければ差し替える
//   おまかせ: 毎回ちがう並びを出したいので、前回の終わりに用意しておいた「次の並び」を出し、また次を用意する

function show(tab, { reshuffle = false } = {}) {
  const token = ++showToken;
  state.touched = false;
  prepareView();
  if (tab === "favorites" || tab === "recent") return load(true);
  if (tab === "random") return showRandom(token, reshuffle);
  return showList(tab, token);
}

// 差し替えてよいか。触っておらず、出してから 1.5 秒以内のときだけ
function canReplace() {
  return !state.touched && Date.now() - state.shownAt < 1500;
}

async function showList(sort, token) {
  const key = `list:${sort}`;
  const cached = await readCache(key);
  if (token !== showToken) return;
  if (cached) render(cached);
  else showSkeleton();
  try {
    const fresh = await listImages({ sort, page: 1 });
    await writeCache(key, fresh);
    if (token !== showToken) return;
    if (!cached || (canReplace() && !sameImages(cached.images, fresh.images))) render(fresh);
  } catch {
    if (!cached && token === showToken) showLoadError();
  }
}

async function showRandom(token, reshuffle) {
  // 用意しておいた次の並びを使う。開いた直後だけは、前回の終わりに置いた並びを storage から読む
  let set = null;
  if (state.nextRandom) {
    const pending = state.nextRandom;
    state.nextRandom = null;
    if (reshuffle) showSkeletonIfSlow(pending, token);
    set = await pending;
  } else if (!reshuffle) {
    set = await readCache(randomCacheKey());
    // 同じ並びを二度出さないよう、使ったら消す（次の並びは下で用意する）
    if (set) dropCache(randomCacheKey());
  }
  if (token !== showToken) return;
  if (!set) {
    showSkeleton();
    set = await fetchRandomSet().catch(() => null);
    if (token !== showToken) return;
    if (!set) return showLoadError();
  }
  state.seed = set.seed;
  render(set);
  prepareNextRandom();
}

// おまかせの並びはタグごとに置く（タグを替えて開き直したとき、前のタグの並びを出さないように）
function randomCacheKey(tag = state.tag) {
  return tag ? `list:random:${tag}` : "list:random";
}

// 用意が間に合っていないときだけ、骨組みを出す
function showSkeletonIfSlow(pending, token) {
  let done = false;
  pending.finally(() => (done = true));
  setTimeout(() => !done && token === showToken && showSkeleton(), 120);
}

async function fetchRandomSet() {
  const seed = newSeed();
  const res = await listImages({ sort: "random", seed, page: 1, tag: state.tag });
  return { seed, ...res };
}

// 次に開いたとき・「並べ直す」を押したときに出す並びを、裏で取っておく。最初の数枚の画像も先に読んでおく。
// 取れなかったときは null（並べ直すでは、その場で取り直す）
function prepareNextRandom() {
  const key = randomCacheKey();
  const pending = fetchRandomSet()
    .then(async (set) => {
      await writeCache(key, set);
      for (const item of set.images.slice(0, 6)) new Image().src = urlsOf(item).thumbUrl;
      return set;
    })
    .catch(() => null);
  state.nextRandom = pending;
}

function prepareView() {
  empty.hidden = true;
  more.hidden = true;
  bar.hidden = state.tab !== "random";
  $("bar-text").textContent = t(mode === "embed" ? "barPaste" : "barCopy");
  $("body").scrollTop = 0;
}

function showSkeleton() {
  grid.replaceChildren(...Array.from({ length: 6 }, () => el("li", { className: "skeleton" })));
}

function render({ images, nextPage }) {
  state.page = nextPage ?? 1;
  state.shownAt = Date.now();
  grid.replaceChildren(...images.map(tile));
  more.hidden = !nextPage;
  empty.hidden = true;
  if (images.length === 0) showEmpty(emptyText());
}

function showLoadError() {
  grid.replaceChildren();
  showEmpty(t("loadFailed"));
}

function sameImages(a, b) {
  return a.length === b.length && a.every((x, i) => x.id === b[i].id);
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

// お気に入り・最近（ブラウザの中にあるのですぐ読める）と、「もっと見る」の続き
async function load(reset) {
  // タブを切り替えたとき（reset）は、読み込み中の「もっと見る」を待たない。古い結果は token で捨てる
  if (!reset && state.loading) return;
  state.loading = true;
  const token = showToken;
  if (reset) state.page = 1;
  empty.hidden = true;
  more.hidden = true;

  try {
    let items;
    let nextPage = null;
    if (state.tab === "favorites") items = await getFavorites();
    else if (state.tab === "recent") items = await getRecent();
    else {
      const res = await listImages({ sort: state.tab, seed: state.seed, page: state.page, tag: state.tab === "random" ? state.tag : null });
      items = res.images;
      nextPage = res.nextPage;
    }
    if (token !== showToken) return;
    if (reset) grid.replaceChildren();
    // 前回の 1 ページ目を出したまま続きを読むと、そのあいだに増えた分だけ重なる。もう並んでいるものは足さない
    const shown = new Set([...grid.querySelectorAll("[data-id]")].map((li) => li.dataset.id));
    grid.append(...items.filter((item) => !shown.has(item.id)).map(tile));
    if (nextPage) state.page = nextPage;
    more.hidden = !nextPage;
    if (reset && items.length === 0) showEmpty(emptyText());
  } catch {
    if (token !== showToken) return;
    if (reset) showLoadError();
    else more.hidden = false;
  } finally {
    if (token === showToken) state.loading = false;
  }
}

function emptyText() {
  if (state.tab === "favorites") return t("emptyFavorites");
  if (state.tab === "recent") return t("emptyRecent");
  if (state.tab === "random" && state.tag) return t("emptyTag");
  return t("emptyAll");
}

function showEmpty(text) {
  empty.textContent = text;
  empty.hidden = false;
}

function tile(item) {
  const { thumbUrl, imageUrl } = urlsOf(item);
  const li = el("li", { className: "tile" });
  li.dataset.id = item.id;
  const hit = el("button", { type: "button", className: "tile__hit", title: item.title || item.caption });
  hit.setAttribute("aria-label", t(mode === "embed" ? "tilePaste" : "tileCopy", [item.title || item.caption]));
  const img = el("img", { src: thumbUrl, alt: "", width: 400, height: 250, loading: "lazy", decoding: "async" });
  // サムネイルが読めなければ元の画像を試す。それも無ければ、隠された・消された画像として扱う
  img.addEventListener("error", () => {
    if (img.src === thumbUrl) {
      img.src = imageUrl;
      return;
    }
    // お気に入り・最近は ☆ で外せるよう残し、薄く出す。一覧からは外す
    if (state.tab === "favorites" || state.tab === "recent") {
      li.classList.add("is-gone");
      hit.disabled = true;
      hit.title = t("imageGone");
    } else {
      li.hidden = true;
    }
  });
  hit.append(img);
  hit.addEventListener("click", () => use(item, li));

  const star = el("button", { type: "button", className: "tile__star" });
  setStar(star, state.favorites.has(item.id));
  star.innerHTML +=
    '<svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true"><path d="M8 1.8l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>';
  star.addEventListener("click", async () => {
    state.touched = true;
    const on = await toggleFavorite(item);
    if (on) state.favorites.add(item.id);
    else state.favorites.delete(item.id);
    setStar(star, on);
    toast(t(on ? "favAdded" : "favRemoved"));
    if (!on && state.tab === "favorites") li.remove();
  });

  li.append(hit, star);
  return li;
}

function setStar(star, on) {
  star.setAttribute("aria-pressed", String(on));
  star.setAttribute("aria-label", t(on ? "favRemove" : "favAdd"));
}

async function use(item, li) {
  const { markdown } = urlsOf(item);
  if (mode === "embed") {
    tellParent({ type: "pick", markdown });
  } else {
    try {
      await navigator.clipboard.writeText(markdown);
    } catch {
      toast(t("copyFailed"));
      return;
    }
    li.classList.add("is-done");
    setTimeout(() => li.classList.remove("is-done"), 1200);
    toast(t("copied"));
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
    hint.textContent = t("hintEsc");
  } else if (key) {
    hint.innerHTML = escapeHtml(t("hintShortcut", ["@KEY@"])).replace("@KEY@", `<kbd>${escapeHtml(key)}</kbd>`);
  } else {
    hint.textContent = t("hintRightClick");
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

