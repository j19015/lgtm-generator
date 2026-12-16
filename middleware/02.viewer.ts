// どのページでも、ヘッダーにログイン状態を、フッターに支援のリンクと画面の色を出せるように shared に入れる
import { defineMiddleware } from "void";
import { LANG_HINT_COOKIE, alternates, prefersJapanese, splitLocale } from "../src/locale";
import { siteVars } from "../src/site";
import { type Theme, themeFromCookie } from "../src/theme";
import { countReviews, getViewer, type Viewer } from "../src/viewer";

declare module "void" {
  interface CloudContextVariables {
    shared: { viewer: Viewer | null; sponsorsUrl: string | null; theme: Theme; englishHint: string | null };
  }
}

export default defineMiddleware(async (c, next) => {
  // shared を使うのはページだけ。API と画像では、管理者かどうかも審査の件数も調べない（D1 を読まない）
  const path = new URL(c.req.url).pathname;
  const isPage = !path.startsWith("/api/") && !path.startsWith("/i/");
  const viewer = isPage ? await getViewer() : null;
  if (viewer?.isAdmin) viewer.reviewCount = await countReviews();
  c.set("shared", {
    viewer,
    sponsorsUrl: siteVars().SPONSORS_URL || null,
    // フッターの「画面の色」を、サーバーの描画の時点から選んだ値で出すため（JS が動く前の読み上げも正しくなる）
    theme: themeFromCookie(c.req.header("Cookie")),
    // 日本語のページを、日本語を1番に望まないブラウザで開いた人に、英語版の URL を渡す（レイアウトが上に案内を出す）。
    // 自動では移さない（Google の案内）。サーバーで描くので、開いた後に画面が動かない。閉じたら Cookie で出さない
    englishHint: isPage ? englishHintFor(path, c.req.header("Accept-Language"), c.req.header("Cookie")) : null,
  });
  await next();
  // 案内の有無がブラウザの言語で変わるので、途中のキャッシュに伝える
  if (isPage && splitLocale(path).lang === "ja" && alternates(path)) c.res.headers.append("Vary", "Accept-Language");
});

function englishHintFor(path: string, acceptLanguage: string | undefined, cookie: string | undefined): string | null {
  if (splitLocale(path).lang !== "ja" || prefersJapanese(acceptLanguage)) return null;
  if ((cookie ?? "").split(/;\s*/).some((p) => p === `${LANG_HINT_COOKIE}=0`)) return null;
  return alternates(path)?.en ?? null;
}
