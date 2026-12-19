// コピーがどこから来たか（サイト・Chrome 拡張）を、POST /api/images/:id/copy の Origin ヘッダーで見分ける。
// 利用状況を経路ごとに見るため（copy_sources）。拡張の service worker や拡張のページからの fetch には、
// ブラウザが Origin: chrome-extension://<拡張の ID> を付ける。ストア版と ZIP 版は ID が違うので、ここで分けられる。
// 拡張側を変えずに数えられるので、今入っている古い版の拡張の分もそのまま数えられる
import { isAllowedOrigin } from "./origin";

// Chrome ウェブストアで公開している拡張の ID（pages/extension.tsx のストアの URL と同じ）
export const STORE_EXTENSION_ID = "dpdgjmleoojebcenannplkihhcekijbc";

/** site: このサイトの画面 / ext: ストア版の拡張 / ext-zip: ほかの ID の拡張（ZIP 版・開発中） / other: Origin なし（curl など） */
export type CopySource = "site" | "ext" | "ext-zip" | "other";

export function copySource(origin: string | undefined, self: string): CopySource {
  if (!origin) return "other";
  if (origin.startsWith("chrome-extension://")) {
    return origin === `chrome-extension://${STORE_EXTENSION_ID}` ? "ext" : "ext-zip";
  }
  // ほかのサイトからの POST は middleware の Origin の確認で断られ、ここまで来ない
  return isAllowedOrigin(origin, self) ? "site" : "other";
}
