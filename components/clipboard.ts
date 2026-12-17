import type { ToastExtra } from "./Toast";
import { tr } from "./i18n";
import { type CopyFormat, formatLabel, formatText } from "./copy-formats";
import { type RecentImage, hasSeen, markSeen, readRecent, rememberCopy } from "./recent";
import { isGalleryPath } from "../src/gallery-sort";

// クリップボードへのコピーと、画面下の通知。どのページからも使う
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // 古いブラウザや権限がないときの予備
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

export function toast(message: string, tone: "ok" | "error" = "ok", extra: ToastExtra = {}) {
  window.dispatchEvent(new CustomEvent("lgtm:toast", { detail: { message, tone, ...extra } }));
}

// コピーした回数を数える（失敗しても気にしない）
export function countCopy(id: string) {
  fetch(`/api/images/${id}/copy`, { method: "POST", keepalive: true }).catch(() => {});
}

// remember: 「最近コピーした画像」に残すか。審査待ちの自分の投稿などは残さない
// thumb: トーストに画像の見本を出す（「おまかせ」のように、何が入ったか画面で見えていないとき）
// format: Markdown 以外の形式でコピーする（最近の列で、詳細ページで選んだ形式をもう一度。第2期 H20）
type CopyOptions = { remember?: boolean; thumb?: boolean; action?: ToastExtra["action"]; format?: CopyFormat };

export async function copyMarkdown(image: RecentImage, opts: CopyOptions = {}): Promise<boolean> {
  const ok = await copyText(formatText(opts.format ?? "md", image));
  if (ok) afterCopy(image, opts);
  else toast(tr("コピーできませんでした", "Couldn’t copy"), "error");
  return ok;
}

// コピーできた後の片付け（数える・最近に残す・知らせる）。先にクリップボードへ書いたとき（おまかせの Promise の形）にも使う
export function afterCopy(image: RecentImage, { remember = true, thumb = false, action, format = "md" }: CopyOptions = {}) {
  countCopy(image.id);
  // 初めてのコピー（履歴が空で、トップでコピーしたこともない）なら、貼る場所を添える。
  // コピーできても、次に何をすればよいか分からず離れる人がいるため（Giphy や gitmoji の「Copied」だけでは足りない人向け）
  const first = format === "md" && !hasSeen() && readRecent().length === 0;
  if (remember) rememberCopy(image, format);
  // トップでコピーしたら、次から説明を畳む（第2期 N5）
  if (isGalleryPath(location.pathname)) markSeen();
  // 見本を出すとき（おまかせ）は、画面では見えていない画像なので、読み上げで文字と撮った人を伝える
  const who = thumb ? creditOf(image) : null;
  const spoken = thumb
    ? tr(`${image.caption}${who ? `（${who}）` : ""}の Markdown をコピーしました`, `Copied the Markdown for ${image.caption}${who ? ` (${who})` : ""}`)
    : undefined;
  const label = formatLabel(format);
  const note = first ? tr("GitHub の PR のコメント欄に貼ると、画像で表示されます", "Paste it into a GitHub PR comment to show the image") : undefined;
  toast(tr(`${label} をコピーしました`, format === "md" ? "Copied the Markdown" : `${label} copied`), "ok", {
    thumb: thumb ? thumbOf(image.imageUrl) : undefined,
    action,
    spoken: note ? `${spoken ?? tr(`${label} をコピーしました`, "Copied the Markdown")}${tr("。", ". ")}${note}` : spoken,
    note,
  });
}

// 撮った人・投稿した人（一覧の画像なら持っている。最近の列の画像は持っていない）
function creditOf(image: RecentImage): string | null {
  const x = image as RecentImage & { credit?: { creator?: string | null } | null; uploader?: { name?: string | null } | null };
  const name = x.credit?.creator ?? x.uploader?.name;
  return name ? `${x.credit?.creator ? tr("写真", "Photo") : tr("投稿", "Uploaded by")}${tr(": ", x.credit?.creator ? ": " : " ")}${name}` : null;
}

// 小さく出すときのサムネイル（/i/:id.thumb.webp）。保存した imageUrl しか持たないので、そこから作る
export function thumbOf(imageUrl: string): string {
  return imageUrl.replace(/(\/i\/[A-Za-z0-9_-]+)\.webp$/, "$1.thumb.webp");
}
