// どのページでも、ヘッダーにログイン状態を、フッターに支援のリンクを出せるように shared に入れる
import { defineMiddleware } from "void";
import { siteVars } from "../src/site";
import { getViewer, type Viewer } from "../src/viewer";

declare module "void" {
  interface CloudContextVariables {
    shared: { viewer: Viewer | null; sponsorsUrl: string | null };
  }
}

export default defineMiddleware(async (c, next) => {
  c.set("shared", { viewer: await getViewer(), sponsorsUrl: siteVars().SPONSORS_URL || null });
  await next();
});
