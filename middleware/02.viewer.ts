// どのページでも、ヘッダーにログイン状態を、フッターに支援のリンクと画面の色を出せるように shared に入れる
import { defineMiddleware } from "void";
import { siteVars } from "../src/site";
import { type Theme, themeFromCookie } from "../src/theme";
import { countReviews, getViewer, type Viewer } from "../src/viewer";

declare module "void" {
  interface CloudContextVariables {
    shared: { viewer: Viewer | null; sponsorsUrl: string | null; theme: Theme };
  }
}

export default defineMiddleware(async (c, next) => {
  const viewer = await getViewer();
  // 管理者のナビに出す審査の件数は、ページを描くときだけ数える（API や画像の取得のたびには数えない）
  const path = new URL(c.req.url).pathname;
  if (viewer?.isAdmin && !path.startsWith("/api/") && !path.startsWith("/i/")) viewer.reviewCount = await countReviews();
  c.set("shared", {
    viewer,
    sponsorsUrl: siteVars().SPONSORS_URL || null,
    // フッターの「画面の色」を、サーバーの描画の時点から選んだ値で出すため（JS が動く前の読み上げも正しくなる）
    theme: themeFromCookie(c.req.header("Cookie")),
  });
  await next();
});
