import type { ToastExtra } from "./Toast";
import { type RecentImage, rememberCopy } from "./recent";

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
export async function copyMarkdown(
  image: RecentImage,
  { remember = true, thumb = false, action }: { remember?: boolean; thumb?: boolean; action?: ToastExtra["action"] } = {},
): Promise<boolean> {
  const ok = await copyText(image.markdown);
  if (ok) {
    countCopy(image.id);
    if (remember) rememberCopy(image);
    toast("Markdown をコピーしました", "ok", { thumb: thumb ? thumbOf(image.imageUrl) : undefined, action });
  } else {
    toast("コピーできませんでした", "error");
  }
  return ok;
}

// 小さく出すときのサムネイル（/i/:id.thumb.webp）。保存した imageUrl しか持たないので、そこから作る
export function thumbOf(imageUrl: string): string {
  return imageUrl.replace(/(\/i\/[A-Za-z0-9_-]+)\.webp$/, "$1.thumb.webp");
}
