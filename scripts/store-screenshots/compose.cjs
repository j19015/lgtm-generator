// shoot.cjs の素材から、ストアのスクリーンショット（1280x800、5 枚）とプロモーション タイル（440x280）を作る。
// 使い方: node scripts/store-screenshots/compose.cjs   → docs/store/<言語>-<番号>.png・<言語>-tile-440x280.png
// 日本語は Noto Sans JP、英語は Inter で描く（入っていない環境では別の字形になるので、入れてから撮る）。
// 色はサイトと同じ紙（#f4f2ec）・インク・承認の緑。グラデーションと大きな影は使わない。
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "../..");
const RAW = path.join(__dirname, "raw");
const OUT = path.join(ROOT, "docs/store");
fs.mkdirSync(OUT, { recursive: true });
const fileUrl = (p) => "file://" + p;
const ANTON = fileUrl(path.join(ROOT, "extension/fonts/Anton-Regular.ttf"));

// 写っている CC BY の写真のクレジット（mock/CREDITS.md）
const GRID_CREDIT =
  "Photos via Wikimedia Commons, LGTM text added: Mike Baird (CC BY 2.0), Crusier (CC BY 3.0), Christopher Michel (CC BY 2.0), Christian Ferrer (CC BY 4.0); Rainer Lippert, NASA/JPL, Hartmann Schedel (public domain)";
const OTTER_CREDIT = "Photo: Mike Baird, CC BY 2.0, via Wikimedia Commons (LGTM text added)";

// crop は素材の CSS ピクセル（素材は 2 倍で撮っている）。before があると上下に並べる
const SLIDES = {
  ja: [
    { img: "picker.png", overlay: "embed.png", crop: [0, 84, 1000, 570], credit: GRID_CREDIT, h: "コメント欄から\nLGTM 画像を選ぶ", p: "コメント欄の右下の ▾ から、おまかせ・新着・人気・お気に入りの中を選べます。" },
    { img: "inserted.png", before: "button.png", crop: [73, 445, 912, 210], h: "ボタン 1 つで\nおまかせの 1 枚", p: "「LGTM」を押すと、画像の Markdown がカーソルの位置に入ります。Alt+Shift+L でも貼れます。" },
    { img: "result.png", crop: [8, 276, 984, 476], credit: OTTER_CREDIT, h: "レビューに\n画像がそのまま出ます", p: "貼られるのは普通の Markdown です。画像は lgtmkit.com の詳細ページにリンクし、写真のクレジットを確かめられます。" },
    { img: "popup.png", crop: [0, 0, 380, 560], credit: GRID_CREDIT, h: "ツールバーと\n右クリックからも", p: "アイコンを押すと選ぶ画面が開きます。入力欄の右クリックの「LGTM」なら、GitHub 以外でも使えます。" },
    { img: "options.png", crop: [0, 0, 600, 412], h: "おまかせは\n猫や犬に絞れます", p: "ログインは不要で、広告も解析もありません。写真は Wikimedia Commons の CC0・CC BY・パブリックドメインです。" },
  ],
  en: [
    { img: "picker.png", overlay: "embed.png", crop: [0, 84, 1000, 570], credit: GRID_CREDIT, h: "Pick an image\nright in the\ncomment box", p: "Open ▾ at the bottom right of the comment box and choose from Random, New, Popular and Favorites." },
    { img: "inserted.png", before: "button.png", crop: [73, 445, 912, 210], h: "One click,\none LGTM image", p: 'Click "LGTM" to paste the image Markdown at the cursor. Alt+Shift+L works too.' },
    { img: "result.png", crop: [8, 276, 984, 476], credit: OTTER_CREDIT, h: "It shows up in\nyour review as is", p: "It's plain Markdown. The image links to its page on lgtmkit.com, where the photo credit lives." },
    { img: "popup.png", crop: [0, 0, 380, 560], credit: GRID_CREDIT, h: "From the toolbar\nor right-click menu", p: 'Click the icon to open the picker. Right-click "LGTM" works in text boxes outside GitHub too.' },
    { img: "options.png", crop: [0, 0, 600, 412], h: "Narrow random\npicks to cats\nor dogs", p: "No sign-in, no ads, no analytics. Photos are CC0, CC BY or public domain from Wikimedia Commons." },
  ],
};

// PNG の幅（IHDR）。素材は deviceScaleFactor 2 なので CSS ピクセルは半分
const cssWidth = (file) => fs.readFileSync(file).readUInt32BE(16) / 2;

const BRAND = `<div class="brand"><span class="stamp"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>LGTM<small>lgtmkit</small></div>`;

const BASE_CSS = `
  @font-face { font-family: Anton; src: url(${ANTON}); }
  * { box-sizing: border-box; margin: 0; }
  body { background: #f4f2ec; color: #141413; overflow: hidden; }
  .brand { display: flex; align-items: center; gap: 10px; font: 28px/1 Anton; letter-spacing: .02em; }
  .brand small { font: 14px/1 ui-monospace, "DejaVu Sans Mono", monospace; color: #6b675e; letter-spacing: 0; margin: 8px 0 0 2px; }
  .stamp { width: 30px; height: 30px; border-radius: 50%; background: #17794a; display: grid; place-items: center; }
`;

function shotHtml(lang, file, crop, s, overlay) {
  const [x, y, w, h] = crop;
  const src = path.join(RAW, lang, file);
  let html = `<img src="${fileUrl(src)}" style="width:${Math.round(cssWidth(src) * s)}px;left:${-Math.round(x * s)}px;top:${-Math.round(y * s)}px">`;
  if (overlay) {
    const box = JSON.parse(fs.readFileSync(path.join(RAW, lang, "picker-box.json"), "utf8"));
    const o = path.join(RAW, lang, overlay);
    html += `<img src="${fileUrl(o)}" style="width:${Math.round(box.width * s)}px;left:${Math.round((box.x - x) * s)}px;top:${Math.round((box.y - y) * s)}px">`;
  }
  return `<div class="shot" style="width:${Math.round(w * s)}px;height:${Math.round(h * s)}px">${html}</div>`;
}

function slide(lang, i, c) {
  const [, , w, h] = c.crop;
  const s = c.before ? Math.min(790 / w, 300 / h) : Math.min(790 / w, 660 / h);
  const right = c.before
    ? `<div class="stack">${shotHtml(lang, c.before, c.crop, s)}<div class="arrow">↓</div>${shotHtml(lang, c.img, c.crop, s)}</div>`
    : shotHtml(lang, c.img, c.crop, s, c.overlay);
  const ja = lang === "ja";
  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE_CSS}
  body { width: 1280px; height: 800px; font-family: Inter, ${ja ? '"Noto Sans JP", "Noto Sans JP Thin", ' : ""}sans-serif; display: flex; align-items: center; padding: 0 56px; gap: 48px; }
  .text { width: 330px; flex: none; }
  .brand { margin-bottom: 36px; }
  .num { font: 15px/1 ui-monospace, "DejaVu Sans Mono", monospace; color: #6b675e; margin-bottom: 14px; }
  h1 { font-size: ${ja ? 32 : 36}px; line-height: 1.28; font-weight: 700; letter-spacing: ${ja ? "0.01em" : "-0.01em"}; white-space: pre-line; }
  p { margin-top: 22px; font-size: 17px; line-height: 1.75; color: #3a3833; }
  .shot { flex: none; border: 1px solid #d8d4c8; border-radius: 10px; overflow: hidden; background: #fff; position: relative; }
  .shot img { position: absolute; }
  .stack { display: flex; flex-direction: column; align-items: center; gap: 10px; }
  .arrow { font-size: 26px; color: #17794a; line-height: 1; }
  .credit { position: absolute; left: 56px; right: 56px; bottom: 22px; font: 11px/1.4 Inter, sans-serif; color: #8a8579; }
  </style></head><body>
  <div class="text">${BRAND}<div class="num">0${i + 1} / 0${SLIDES[lang].length}</div><h1>${c.h}</h1><p>${c.p}</p></div>
  ${right}
  ${c.credit ? `<div class="credit">${c.credit}</div>` : ""}
  </body></html>`;
}

function tile(lang) {
  const t = lang === "ja" ? "GitHub のレビューに<br>LGTM 画像を貼る" : "LGTM images for<br>GitHub code review";
  const otter = fileUrl(path.join(__dirname, "mock/otter.webp"));
  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE_CSS}
  body { width: 440px; height: 280px; font-family: Inter, "Noto Sans JP", "Noto Sans JP Thin", sans-serif; position: relative; }
  .text { position: absolute; left: 24px; top: 26px; }
  .brand { margin-bottom: 22px; }
  h1 { font-size: 20px; line-height: 1.45; font-weight: 700; width: 200px; margin-top: 4px; }
  .img { position: absolute; right: 22px; bottom: 22px; width: 208px; height: 130px; border-radius: 6px; background: url(${otter}) center / cover; }
  .credit { position: absolute; right: 22px; bottom: 7px; font: 8px/1 Inter, sans-serif; color: #8a8579; }
  </style></head><body>
  <div class="img"></div><div class="credit">Photo: Mike Baird, CC BY 2.0 (LGTM text added)</div>
  <div class="text">${BRAND}<h1>${t}</h1></div>
  </body></html>`;
}

(async () => {
  const browser = await chromium.launch();
  const tmp = path.join(__dirname, "raw", "page.html");
  const render = async (html, size, out) => {
    const page = await browser.newPage({ viewport: size, deviceScaleFactor: 1 });
    fs.writeFileSync(tmp, html);
    await page.goto(fileUrl(tmp));
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(OUT, out) });
    await page.close();
  };
  for (const lang of ["ja", "en"]) {
    for (const [i, c] of SLIDES[lang].entries()) await render(slide(lang, i, c), { width: 1280, height: 800 }, `${lang}-${i + 1}.png`);
    await render(tile(lang), { width: 440, height: 280 }, `${lang}-tile-440x280.png`);
  }
  await browser.close();
})();
