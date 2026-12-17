// お気に入りと最近使ったもの。ログインなしで、ブラウザの中だけに保存する。
// お気に入りは同じ Google アカウントの Chrome に同期する（storage.sync）。最近使ったものはこの端末だけ。
import { isValid } from "./api.js";
import { isTag } from "./tags.js";

const FAVORITES = "favorites";
const RECENT = "recent";
const SETTINGS = "settings";
const MAX_FAVORITES = 60;
const MAX_RECENT = 12;

// theme: 画面の色。system（OS に合わせる、GitHub の中では GitHub の画面に合わせる）・light・dark
// randomTag: おまかせで選ぶ画像のタグ（lib/tags.js。null ならすべて）。ボタン・ショートカット・右クリック・選択画面のおまかせで共通
export const DEFAULT_SETTINGS = { githubButton: true, theme: "system", randomTag: null };

export async function getFavorites() {
  const { [FAVORITES]: list = [] } = await chrome.storage.sync.get(FAVORITES);
  // 形の崩れた値は使わない（Markdown を組み立てられないため。lib/api.js の isValid）
  return Array.isArray(list) ? list.filter(isValid) : [];
}

// 入っていれば外し、なければ先頭に足す。足したら true
export async function toggleFavorite(item) {
  const list = await getFavorites();
  const exists = list.some((f) => f.id === item.id);
  const next = exists ? list.filter((f) => f.id !== item.id) : [pick(item), ...list].slice(0, MAX_FAVORITES);
  await chrome.storage.sync.set({ [FAVORITES]: next });
  return !exists;
}

export async function getRecent() {
  const { [RECENT]: list = [] } = await chrome.storage.local.get(RECENT);
  return Array.isArray(list) ? list.filter(isValid) : [];
}

export async function pushRecent(item) {
  const list = await getRecent();
  const next = [pick(item), ...list.filter((r) => r.id !== item.id)].slice(0, MAX_RECENT);
  await chrome.storage.local.set({ [RECENT]: next });
}

export async function getSettings() {
  const { [SETTINGS]: s = {} } = await chrome.storage.sync.get(SETTINGS);
  const merged = { ...DEFAULT_SETTINGS, ...s };
  // 知らないタグ（サイトから消した語など）は「すべて」に戻す
  if (!isTag(merged.randomTag)) merged.randomTag = null;
  return merged;
}

export async function setSettings(patch) {
  const next = { ...(await getSettings()), ...patch };
  await chrome.storage.sync.set({ [SETTINGS]: next });
  return next;
}

function pick(item) {
  return { id: item.id, caption: item.caption, title: item.title };
}
