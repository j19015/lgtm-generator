// 失敗の知らせに出す文。fetch が通信の段階で失敗すると TypeError（"Failed to fetch"、Safari は "Load failed"）になり、
// 英語のまま出てしまうので、日本語の文に置き換える。サーバーが返した error（日本語）はそのまま出す
export function errorText(err: unknown, fallback: string): string {
  if (err instanceof TypeError) return "通信できませんでした。電波の良い所で、もう一度お試しください";
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

// 応答から文を作る。ログインが切れたとき（401）は本文が英語の "Unauthorized" なので、こちらで言い換える
export function responseError(res: Response, data: { error?: string } | null | undefined): Error {
  if (res.status === 401) return new Error("ログインが切れました。ログインし直してから、もう一度お試しください");
  return new Error(data?.error);
}
