// 書き込みの API を、ほかのサイトのページから呼ばせないための確認。
//
// ログインの要らない書き込み（通報・コピーの回数・写真から作る）は、Cookie が無くても動く。
// そのため、ほかのサイトのページに fetch(..., { mode: "no-cors" }) を書かれると、
// そのページを開いた人のブラウザ（＝人ごとに別の IP）から通報や作成を送らせられてしまう。
// ブラウザは別オリジンへの POST に必ず Origin を付けるので、それを見て断る。
// Origin の無いリクエスト（curl やサーバーからの呼び出し）は、ブラウザ経由の踏み台にならないので通す
import { siteUrl } from "./site";

/** Origin ヘッダーが、このサイト（今のホストか SITE_URL）か Chrome 拡張なら true */
export function isAllowedOrigin(value: string, self: string, opts: { extension?: boolean } = {}): boolean {
  try {
    const u = new URL(value);
    if (opts.extension && u.protocol === "chrome-extension:") return true;
    return u.origin === self || u.origin === siteUrl();
  } catch {
    // "null"（sandbox の iframe やファイルから開いたページ）もここで断る
    return false;
  }
}

/** この API の書き込みに Origin の確認が要るか。ログイン（Better Auth が自分で確かめる）と CSP の報告は外す */
export function needsOriginCheck(method: string, path: string): boolean {
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return false;
  if (!path.startsWith("/api/")) return false;
  if (path.startsWith("/api/auth/")) return false;
  if (path === "/api/csp-report") return false;
  return true;
}
