import { getFavorites, getRecent, getSettings, setSettings } from "../lib/store.js";
import { applyTheme } from "../lib/theme.js";

const githubButton = document.getElementById("githubButton");

async function render() {
  const settings = await getSettings();
  githubButton.checked = settings.githubButton;
  applyTheme(settings.theme);
  for (const r of document.querySelectorAll('input[name="theme"]')) r.checked = r.value === settings.theme;

  const keys = document.getElementById("keys");
  keys.replaceChildren();
  for (const c of await chrome.commands.getAll()) {
    const dt = document.createElement("dt");
    dt.textContent = c.shortcut || "（未設定）";
    const dd = document.createElement("dd");
    dd.textContent = c.name === "_execute_action" ? "画像を選ぶ画面を開く" : c.description;
    keys.append(dt, dd);
  }

  const [fav, recent] = await Promise.all([getFavorites(), getRecent()]);
  document.getElementById("counts").textContent = `お気に入り ${fav.length} 枚・最近使った ${recent.length} 枚`;
}

githubButton.addEventListener("change", () => setSettings({ githubButton: githubButton.checked }));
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

render();
