// どのページでも、ヘッダーにログイン状態を、フッターに支援のリンクと画面の色を出せるように shared に入れる
import { defineMiddleware } from "void";
import { siteVars } from "../src/site";
import { type Theme, themeFromCookie } from "../src/theme";
import { getViewer, type Viewer } from "../src/viewer";

declare module "void" {
  interface CloudContextVariables {
    shared: { viewer: Viewer | null; sponsorsUrl: string | null; theme: Theme };
  }
}

export default defineMiddleware(async (c, next) => {
  c.set("shared", {
    viewer: await getViewer(),
    sponsorsUrl: siteVars().SPONSORS_URL || null,
    // フッターの「画面の色」を、サーバーの描画の時点から選んだ値で出すため（JS が動く前の読み上げも正しくなる）
    theme: themeFromCookie(c.req.header("Cookie")),
  });
  await next();
});
