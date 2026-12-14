// どのページでも、ヘッダーにログイン状態を出せるように shared に入れる
import { defineMiddleware } from "void";
import { getViewer, type Viewer } from "../src/viewer";

declare module "void" {
  interface CloudContextVariables {
    shared: { viewer: Viewer | null };
  }
}

export default defineMiddleware(async (c, next) => {
  c.set("shared", { viewer: await getViewer() });
  await next();
});
