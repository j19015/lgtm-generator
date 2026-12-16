import { tr } from "./i18n";

// 失敗の知らせに出す文。fetch が通信の段階で失敗すると TypeError（"Failed to fetch"、Safari は "Load failed"）になり、
// ブラウザの言葉のまま出てしまうので、ページの言語の文に置き換える。サーバーが返した error はそのまま出す
// （langHeaders() を付けて呼べば、ページの言語で返ってくる）
export function errorText(err: unknown, fallback: string): string {
  if (err instanceof TypeError) return tr("通信できませんでした。電波の良い所で、もう一度お試しください", "Couldn’t connect. Check your connection and try again");
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

// 応答から文を作る。ログインが切れたとき（401）は本文が素の "Unauthorized" なので、こちらで言い換える
export function responseError(res: Response, data: { error?: string } | null | undefined): Error {
  if (res.status === 401) return new Error(tr("ログインが切れました。ログインし直してから、もう一度お試しください", "You’ve been signed out. Sign in again and try once more"));
  return new Error(data?.error);
}
