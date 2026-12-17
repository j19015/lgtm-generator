import { getFavorites, getRecent, getSettings, setSettings } from "../lib/store.js";
import { localize, t } from "../lib/i18n.js";
import { fillTagSelect, isTag } from "../lib/tags.js";
import { applyTheme } from "../lib/theme.js";

const githubButton = document.getElementById("githubButton");
const randomTag = document.getElementById("randomTag");

async function render() {
  const settings = await getSettings();
  githubButton.checked = settings.githubButton;
  fillTagSelect(randomTag, settings.randomTag);
  applyTheme(settings.theme);
  for (const r of document.querySelectorAll('input[name="theme"]')) r.checked = r.value === settings.theme;

  const keys = document.getElementById("keys");
  keys.replaceChildren();
  for (const c of await chrome.commands.getAll()) {
    const dt = document.createElement("dt");
    dt.textContent = c.shortcut || t("optShortcutUnset");
    const dd = document.createElement("dd");
    dd.textContent = c.name === "_execute_action" ? t("commandOpenPicker") : c.description;
    keys.append(dt, dd);
  }

  const [fav, recent] = await Promise.all([getFavorites(), getRecent()]);
  document.getElementById("counts").textContent = t("optCounts", [String(fav.length), String(recent.length)]);
}

githubButton.addEventListener("change", () => setSettings({ githubButton: githubButton.checked }));
randomTag.addEventListener("change", () => setSettings({ randomTag: isTag(randomTag.value) ? randomTag.value : null }));
for (const r of document.querySelectorAll('input[name="theme"]')) {
  r.addEventListener("change", () => {
    applyTheme(r.value);
    setSettings({ theme: r.value });
  });
}
document.getElementById("shortcuts").addEventListener("click", () => {
  chrome.tabs.create({ url: "chrome://extensions/shortcuts" });
});
document.getElementById("clear").addEventListener("click", async () => {
  await chrome.storage.local.remove("recent");
  render();
});

// 選択画面の「おまかせ」タブでタグを替えたときも、開いている設定の画面を合わせる
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "sync" && changes.settings) render();
});

localize();
render();
