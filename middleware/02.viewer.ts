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
  });
  await next();
});
