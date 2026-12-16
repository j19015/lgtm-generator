// 前回の結果を chrome.storage.local に置いておき、開いた瞬間に見せるための入れ物。
// 見せたあとに裏で取り直して置き直す（stale-while-revalidate）。Refined GitHub の webext-storage-cache と同じ考え方。
// ポップアップ・GitHub の中の選択画面・service worker のどこからでも同じものが読める
const PREFIX = "cache:";

// これより古いものは見せない（隠された画像が長く残らないように）
const MAX_AGE_MS = 3 * 24 * 60 * 60 * 1000;

export async function readCache(key, maxAge = MAX_AGE_MS) {
  const name = PREFIX + key;
  const { [name]: entry } = await chrome.storage.local.get(name);
  if (!entry || typeof entry.at !== "number" || Date.now() - entry.at > maxAge) return null;
  return entry.value;
}

export async function writeCache(key, value) {
  await chrome.storage.local.set({ [PREFIX + key]: { at: Date.now(), value } });
}

export async function dropCache(key) {
  await chrome.storage.local.remove(PREFIX + key);
}
