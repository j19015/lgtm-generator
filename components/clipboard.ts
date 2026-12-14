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

export function toast(message: string, tone: "ok" | "error" = "ok") {
  window.dispatchEvent(new CustomEvent("lgtm:toast", { detail: { message, tone } }));
}

// コピーした回数を数える（失敗しても気にしない）
export function countCopy(id: string) {
  fetch(`/api/images/${id}/copy`, { method: "POST", keepalive: true }).catch(() => {});
}

// remember: 「最近コピーした画像」に残すか。審査待ちの自分の投稿などは残さない
export async function copyMarkdown(image: RecentImage, { remember = true } = {}): Promise<boolean> {
  const ok = await copyText(image.markdown);
  if (ok) {
    countCopy(image.id);
    if (remember) rememberCopy(image);
    toast("Markdown をコピーしました。PR のコメント欄に貼り付けてください");
  } else {
    toast("コピーできませんでした", "error");
  }
  return ok;
}
