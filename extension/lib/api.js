// lgtm の公開 API（README の「API」）を呼ぶ。拡張のページと service worker から使う
import { t } from "./i18n.js";
import { ORIGIN } from "./config.js";

async function getJson(path) {
  const res = await fetch(`${ORIGIN}${path}`, { headers: { Accept: "application/json" }, cache: "no-store" });
  if (!res.ok) throw new Error(`${res.status}`);
  return res.json();
}

// sort: random | new | popular。random は seed ごとに決まった並び（ページ送りしても崩れない）
// tag: そのタグの画像だけ（lib/tags.js。設定の「おまかせで選ぶ画像」）
export async function listImages({ sort = "random", seed, page = 1, tag = null } = {}) {
  const q = new URLSearchParams({ sort, page: String(page) });
  if (sort === "random" && seed) q.set("seed", String(seed));
  if (tag) q.set("tag", tag);
  const data = await getJson(`/api/images?${q}`);
  return { images: data.images.filter(isValid).map(compact), nextPage: data.nextPage };
}

export async function randomImage(tag = null) {
  const data = await getJson(tag ? `/api/images/random?tag=${encodeURIComponent(tag)}` : "/api/images/random");
  if (!isValid(data.image)) throw new Error("invalid image");
  return compact(data.image);
}

// 「よく使われている」の並びに数える。失敗しても使う側には関係ない
export function countCopy(id) {
  fetch(`${ORIGIN}/api/images/${encodeURIComponent(id)}/copy`, { method: "POST", keepalive: true }).catch(() => {});
}

// 保存と表示に要るものだけに縮める（chrome.storage.sync の容量が小さいため）
export function compact(image) {
  return { id: image.id, caption: image.caption, title: titleOf(image) };
}

// Markdown に入れる値の形を確かめる。API や保存した値が壊れていても、
// 「](」などで画像の書き方を抜け出して、リンクや @メンションをコメントに混ぜられないように
const ID_RE = /^[A-HJ-NP-Za-km-z2-9]{10}$/;
const CAPTION_RE = /^[A-Za-z0-9 !]{1,20}$/;

export function isValid(image) {
  return !!image && ID_RE.test(image.id) && CAPTION_RE.test(image.caption);
}

export function urlsOf(item) {
  if (!isValid(item)) throw new Error("invalid image");
  const imageUrl = `${ORIGIN}/i/${item.id}.webp`;
  // 一覧に並べる用の 400x250。PR に貼るのは imageUrl
  const thumbUrl = `${ORIGIN}/i/${item.id}.thumb.webp`;
  const pageUrl = `${ORIGIN}/p/${item.id}`;
  return { imageUrl, thumbUrl, pageUrl, markdown: `[![${item.caption}](${imageUrl})](${pageUrl})` };
}

// 右クリックのメニューに出す短い名前。Commons の作品名（File:Cat on a wall.jpg）から作る
function titleOf(image) {
  const raw = image.credit?.title;
  if (!raw) return image.uploader?.name ? t("uploadedBy", [image.uploader.name]) : image.caption;
  const name = raw.replace(/^File:/i, "").replace(/\.[a-z0-9]+$/i, "").replace(/_/g, " ").trim();
  return name.length > 32 ? `${name.slice(0, 31)}…` : name;
}
