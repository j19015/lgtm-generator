// service worker。右クリックのメニュー、ショートカット、GitHub の画面からの頼みごとを受ける
import { countCopy, randomImage, urlsOf } from "./lib/api.js";
import { dropCache, readCache, writeCache } from "./lib/cache.js";
import { ORIGIN } from "./lib/config.js";
import { sitePath, t } from "./lib/i18n.js";
import { getFavorites, getRecent, getSettings, pushRecent } from "./lib/store.js";
import { tagLabel } from "./lib/tags.js";

const MENU_ITEMS_PER_GROUP = 6;
const EVERYWHERE = ["page", "selection", "link", "image", "editable"];

// ---- 右クリックのメニュー ----

let rebuilding = Promise.resolve();

function rebuildMenus() {
  rebuilding = rebuilding.then(buildMenus).catch((err) => console.warn("[lgtm] menu", err));
  return rebuilding;
}

async function buildMenus() {
  await chrome.contextMenus.removeAll();
  const [favorites, recent, { randomTag }] = await Promise.all([getFavorites(), getRecent(), getSettings()]);
  const add = (props) => chrome.contextMenus.create(props);

  add({ id: "root", title: "LGTM", contexts: EVERYWHERE });
  // タグで絞っているときは、メニューの名前でもそう伝える（「#猫 からおまかせで貼る」）
  const label = randomTag ? tagLabel(randomTag) : null;
  add({ id: "random:insert", parentId: "root", title: label ? t("menuInsertRandomTag", [label]) : t("menuInsertRandom"), contexts: ["editable"] });
  add({ id: "random:copy", parentId: "root", title: label ? t("menuCopyRandomTag", [label]) : t("menuCopyRandom"), contexts: ["page", "selection", "link", "image"] });

  add({ id: "sep1", parentId: "root", type: "separator", contexts: EVERYWHERE });
  addGroup(add, "fav", t("menuFavorites"), favorites, t("menuFavoritesEmpty"));
  addGroup(add, "recent", t("menuRecent"), recent, t("menuRecentEmpty"));

  add({ id: "sep2", parentId: "root", type: "separator", contexts: EVERYWHERE });
  add({ id: "pick", parentId: "root", title: t("menuPick"), contexts: EVERYWHERE });
}

function addGroup(add, key, title, items, emptyText) {
  add({ id: key, parentId: "root", title, contexts: EVERYWHERE });
  if (items.length === 0) {
    add({ id: `${key}:empty`, parentId: key, title: emptyText, enabled: false, contexts: EVERYWHERE });
    return;
  }
  for (const item of items.slice(0, MENU_ITEMS_PER_GROUP)) {
    add({ id: `${key}:${item.id}`, parentId: key, title: item.title || item.caption, contexts: EVERYWHERE });
  }
}

chrome.runtime.onInstalled.addListener((details) => {
  rebuildMenus();
  refillRandom();
  // 入れた直後に、使い方（3つの使い道）を見せる
  if (details.reason === "install") chrome.tabs.create({ url: sitePath(ORIGIN, "/extension?installed=1") });
});
chrome.runtime.onStartup.addListener(rebuildMenus);
chrome.storage.onChanged.addListener((changes, area) => {
  if (changes.favorites || changes.recent) rebuildMenus();
  // おまかせのタグを替えたら、メニューの名前と、先に選んでおいた1枚を替える
  // 0.4.0 で保存した設定には randomTag が無い（undefined）ので、null とそろえて比べる
  if (area === "sync" && changes.settings && (changes.settings.oldValue?.randomTag ?? null) !== (changes.settings.newValue?.randomTag ?? null)) {
    rebuildMenus();
    refillRandom();
  }
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const id = String(info.menuItemId);
  if (id === "pick") return openPicker();
  const item = await resolveMenuItem(id);
  if (!item || !tab?.id) return;
  await deliver(tab.id, item, info.frameId);
});

async function resolveMenuItem(menuId) {
  if (menuId.startsWith("random:")) return takeRandom().catch(() => null);
  const [group, imageId] = menuId.split(":");
  const list = group === "fav" ? await getFavorites() : group === "recent" ? await getRecent() : [];
  return list.find((x) => x.id === imageId) ?? null;
}

async function openPicker() {
  try {
    await chrome.action.openPopup();
  } catch {
    // ポップアップを開けない画面（ほかのウインドウが前にあるときなど）は、小さなウインドウで開く
    chrome.windows.create({ url: chrome.runtime.getURL("picker/picker.html?window=1"), type: "popup", width: 400, height: 600 });
  }
}

// ---- おまかせの 1 枚 ----
// 押してから通信を待たずに貼れるよう、次の 1 枚を先に選んで chrome.storage.local に置いておく。
// 使ったらすぐ次を選ぶ。隠された画像を PR に貼らないよう、置いておくのは 1 時間まで。
// 設定でタグを選んでいれば、そのタグの中から選ぶ（lib/tags.js）。置いておく1枚にはタグも書き、替わっていたら使わない
const NEXT_RANDOM = "random:next";
const NEXT_RANDOM_MAX_AGE = 60 * 60 * 1000;

// 続けて押されたときに同じ 1 枚を 2 回使わないよう、取り出しは 1 本ずつ順に行う
let taking = Promise.resolve();

function takeRandom() {
  const next = taking.then(async () => {
    const { randomTag } = await getSettings();
    const ready = await readCache(NEXT_RANDOM, NEXT_RANDOM_MAX_AGE);
    await dropCache(NEXT_RANDOM);
    const item = ready && (ready.tag ?? null) === randomTag && ready.item ? ready.item : await randomInTag(randomTag);
    refillRandom();
    return item;
  });
  taking = next.catch(() => {});
  return next;
}

// タグの画像がまだ無い・取れないときは、すべてから選ぶ（ボタンを押して何も起きないより、LGTM が貼れるほうがよい）
async function randomInTag(tag) {
  if (!tag) return randomImage(null);
  try {
    return await randomImage(tag);
  } catch {
    return randomImage(null);
  }
}

// 続けて呼ばれても（タグを続けて替えたときなど）、最後に呼んだ分だけを置く
let refillToken = 0;
async function refillRandom() {
  const token = ++refillToken;
  try {
    const { randomTag } = await getSettings();
    const item = await randomInTag(randomTag);
    if (token === refillToken) await writeCache(NEXT_RANDOM, { tag: randomTag, item });
  } catch {
    // 取れなければ、次に使うときにその場で取る
    if (token === refillToken) await dropCache(NEXT_RANDOM).catch(() => {});
  }
}

// ---- ショートカット（Alt+Shift+L） ----

chrome.commands.onCommand.addListener(async (command, tab) => {
  if (command !== "insert-random" || !tab?.id) return;
  const item = await takeRandom().catch(() => null);
  if (item) await deliver(tab.id, item);
});

// ---- 貼る・コピーする ----

// 入力欄にカーソルがあれば貼り、なければクリップボードに入れる
async function deliver(tabId, item, frameId) {
  const { markdown } = urlsOf(item);
  try {
    const results = await chrome.scripting.executeScript({
      target: frameId === undefined ? { tabId, allFrames: true } : { tabId, frameIds: [frameId] },
      func: insertOrCopy,
      args: [markdown, t("copiedMarkdown")],
    });
    const done = results.map((r) => r.result).find(Boolean);
    if (done) await markUsed(item);
    else flashBadge(tabId);
  } catch (err) {
    // chrome:// やウェブストアのページには入れない
    console.warn("[lgtm] cannot run on this page", err?.message);
    flashBadge(tabId);
  }
}

async function markUsed(item) {
  countCopy(item.id);
  await pushRecent(item);
}

function flashBadge(tabId) {
  chrome.action.setBadgeBackgroundColor({ color: "#b3261e", tabId });
  chrome.action.setBadgeText({ text: "!", tabId });
  chrome.action.setTitle({ title: t("cannotPasteHere"), tabId });
  setTimeout(() => {
    chrome.action.setBadgeText({ text: "", tabId });
    chrome.action.setTitle({ title: t("actionTitle"), tabId });
  }, 4000);
}

// ページの中で動く関数。外の変数は使えない（chrome.scripting が文字列にして送る）
async function insertOrCopy(markdown, copiedText) {
  if (!document.hasFocus()) return null;
  let el = document.activeElement;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement;

  const isTextField =
    el instanceof HTMLTextAreaElement ||
    (el instanceof HTMLInputElement && ["text", "search", "url", ""].includes(el.type));
  if (isTextField || el?.isContentEditable) {
    let text = markdown;
    if (isTextField) {
      const before = el.value.slice(0, el.selectionStart ?? 0);
      if (before && !before.endsWith("\n") && el instanceof HTMLTextAreaElement) text = `\n\n${text}`;
    }
    el.focus();
    // execCommand なら GitHub（React）にも入力が伝わり、Ctrl+Z で戻せる
    const ok = document.execCommand("insertText", false, text);
    if (!ok && isTextField) {
      el.setRangeText(text, el.selectionStart ?? el.value.length, el.selectionEnd ?? el.value.length, "end");
      el.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
    }
    return "inserted";
  }

  // <dialog>（showModal）が開いていると、その外に足した要素は下に隠れて操作もできないので、一番上のダイアログの中に足す
  const layer = [...document.querySelectorAll("dialog:modal")].at(-1) ?? document.documentElement;
  let copied = false;
  try {
    await navigator.clipboard.writeText(markdown);
    copied = true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = markdown;
    ta.style.cssText = "position:fixed;opacity:0;pointer-events:none";
    layer.appendChild(ta);
    ta.select();
    copied = document.execCommand("copy");
    ta.remove();
  }
  if (!copied) return null;

  const note = document.createElement("div");
  note.textContent = copiedText;
  note.setAttribute("role", "status");
  note.style.cssText = [
    "position:fixed", "left:50%", "bottom:24px", "transform:translateX(-50%)", "z-index:2147483647",
    "padding:10px 16px", "border-radius:6px", "background:#141413", "color:#f4f2ec",
    "font:13px/1.5 system-ui,sans-serif", "pointer-events:none", "transition:opacity .2s",
  ].join(";");
  layer.appendChild(note);
  setTimeout(() => (note.style.opacity = "0"), 1800);
  setTimeout(() => note.remove(), 2100);
  return "copied";
}

// ---- GitHub の画面（content/github.js）とポップアップからの頼みごと ----

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === "random") {
    takeRandom()
      .then((item) => sendResponse({ ok: true, item, ...urlsOf(item) }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
  if (msg?.type === "used" && msg.item?.id) {
    markUsed(msg.item).then(() => sendResponse({ ok: true }));
    return true;
  }
  return false;
});
