// Chrome ウェブストアに載せる画面を撮る（素材。仕上げは compose.cjs）。
// 拡張を Playwright で読み込み、GitHub の画面は github.html に、lgtmkit.com の API と画像は mock/ に差し替える。
// 使い方: node scripts/store-screenshots/shoot.cjs ja|en   → scripts/store-screenshots/raw/<言語>/*.png
// 言語は --lang ではなく環境変数 LANGUAGE で変わる（docs/devlog/2026-12-16/extension-action-english.md）
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "../..");
const EXT = path.join(ROOT, "extension");
const MOCK = path.join(__dirname, "mock");
const lang = process.argv[2] === "en" ? "en" : "ja";
const OUT = path.join(__dirname, "raw", lang);
fs.mkdirSync(OUT, { recursive: true });

// 画像 ID は API の形（^[A-HJ-NP-Za-km-z2-9]{10}$）に合わせる。ファイルは mock/<名前>.webp
const IMAGES = [
  ["Wt7rAbcd2x", "otter", "LGTM", "Sea otter"],
  ["DishRad5yz", "dish", "LGTM", "Erdfunkstelle Fuchsstadt"],
  ["KatFe2sAb9", "cat", "LGTM", "Felis catus 02"],
  ["WoodCut7rs", "woodcut", "LGTM", "Schedel Damaskus 1497"],
  ["PengWnAb3k", "penguin", "LGTM", "Chinstrap penguin"],
  ["NasaCratr6", "crater", "LGTM!!", "Descent of Phoenix"],
  ["BeachDrft4", "driftwood", "LGTM", "Tronc d'arbre aux Aresquiers"],
];
const FILE = Object.fromEntries(IMAGES.map(([id, file]) => [id, file]));
const API_IMAGES = IMAGES.map(([id, , caption, title]) => ({ id, caption, credit: { title: `File:${title}.jpg` } }));

const TEXT = {
  ja: { greet: "ありがとうございます！", title: "アップロード処理に再試行を足す <span>#128</span>", desc: "失敗したアップロードを最大 3 回まで、間隔をあけて再試行します。タイムアウトのテストも足しました。" },
  en: { greet: "Looks good to me. Thanks!" },
}[lang];

(async () => {
  const ctx = await chromium.launchPersistentContext(fs.mkdtempSync("/tmp/lgtm-store-"), {
    channel: "chromium", // 無いと service worker が起動しない
    headless: true,
    viewport: { width: 1000, height: 760 },
    deviceScaleFactor: 2,
    locale: lang === "ja" ? "ja-JP" : "en-US",
    env: { ...process.env, LANGUAGE: lang, LANG: lang === "ja" ? "ja_JP.UTF-8" : "en_US.UTF-8" },
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
  });
  await ctx.route("https://lgtmkit.com/**", (route) => {
    const u = new URL(route.request().url());
    const cors = { "access-control-allow-origin": "*" };
    if (u.pathname === "/api/images/random") return route.fulfill({ json: { image: API_IMAGES[0] }, headers: cors });
    if (u.pathname === "/api/images") return route.fulfill({ json: { images: API_IMAGES, nextPage: null }, headers: cors });
    const m = u.pathname.match(/^\/i\/([^.]+)(\.thumb)?\.webp$/);
    if (m && FILE[m[1]]) return route.fulfill({ body: fs.readFileSync(path.join(MOCK, `${FILE[m[1]]}${m[2] ?? ""}.webp`)), contentType: "image/webp", headers: cors });
    if (u.pathname.endsWith("/copy")) return route.fulfill({ status: 204 });
    return route.fulfill({ status: 404, body: "" });
  });
  const html = fs.readFileSync(path.join(__dirname, "github.html"), "utf8");
  await ctx.route("https://github.com/**", (r) => r.fulfill({ body: html, contentType: "text/html" }));

  const sw = ctx.serviceWorkers()[0] || (await ctx.waitForEvent("serviceworker"));
  const extId = sw.url().split("/")[2];
  const shot = (p, name, opts = {}) => p.screenshot({ path: path.join(OUT, `${name}.png`), ...opts });

  const page = await ctx.newPage();
  await page.goto("https://github.com/acme/upload-service/pull/128");
  if (TEXT.title) {
    await page.evaluate((t) => {
      document.getElementById("title").innerHTML = t.title;
      document.getElementById("desc").textContent = t.desc;
    }, TEXT);
  }
  await page.click("#c");
  await page.keyboard.type(TEXT.greet + "\n\n");
  await page.waitForTimeout(600);
  await shot(page, "button");

  // ボタンは closed Shadow DOM の中なので、コメント欄の右下からの位置で押す
  const tb = await page.locator("#c").boundingBox();
  const y = tb.y + tb.height - 21.5;
  await page.mouse.click(tb.x + tb.width - 65, y); // LGTM（おまかせ）
  await page.waitForTimeout(1200);
  await shot(page, "inserted");

  await page.fill("#c", TEXT.greet + "\n\n");
  await page.click("#c");
  await page.waitForTimeout(400);
  await page.mouse.click(tb.x + tb.width - 20, y); // ▾（選ぶ画面）
  await page.waitForTimeout(2500);
  await shot(page, "picker");
  // ページの中の iframe は headless だとぼやけて写るので、同じ大きさで別に開いて撮り、compose.cjs で重ねる
  const frame = page.frames().find((f) => f.url().includes("picker.html"));
  const box = await (await frame.frameElement()).boundingBox();
  fs.writeFileSync(path.join(OUT, "picker-box.json"), JSON.stringify(box));
  await page.keyboard.press("Escape");

  const embed = await ctx.newPage();
  await embed.setViewportSize({ width: Math.round(box.width), height: Math.round(box.height) });
  await embed.goto(`chrome-extension://${extId}/picker/picker.html?embed=1&scheme=light`);
  await embed.waitForTimeout(2500);
  await shot(embed, "embed");

  // 貼った結果（Approve のコメント）
  await page.evaluate((greet) => {
    document.getElementById("posted").style.display = "flex";
    document.getElementById("postedText").textContent = greet;
    document.getElementById("postedImg").src = "https://lgtmkit.com/i/Wt7rAbcd2x.webp";
    document.getElementById("editor").style.display = "none";
  }, TEXT.greet);
  await page.waitForTimeout(800);
  await page.evaluate(() => window.scrollTo(0, 200));
  await shot(page, "result");

  // ツールバーのポップアップ
  const pop = await ctx.newPage();
  await pop.setViewportSize({ width: 380, height: 560 });
  await pop.goto(`chrome-extension://${extId}/picker/picker.html`);
  await pop.waitForTimeout(2500);
  await shot(pop, "popup");

  // 設定（おまかせを猫に絞ったところ）
  const opt = await ctx.newPage();
  await opt.setViewportSize({ width: 640, height: 800 });
  await opt.goto(`chrome-extension://${extId}/options/options.html`);
  await opt.waitForTimeout(1200);
  await opt.selectOption("#randomTag", "cat");
  await opt.waitForTimeout(300);
  await shot(opt, "options", { fullPage: true });

  await ctx.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
