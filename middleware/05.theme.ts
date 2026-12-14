// 利用者が選んだ画面の色を <html data-theme> に入れて返す。
// サーバーで入れておくと、読み込みの途中で色が切り替わって見える（ちらつく）ことがない。
// HTML はキャッシュしていないので、Cookie で中身が変わっても困らない
import { defineMiddleware } from "void";
import { themeFromCookie } from "../src/theme";

export default defineMiddleware(async (c, next) => {
  const path = c.req.path;
  if (path.startsWith("/api/") || path.startsWith("/i/")) return next();
  const theme = themeFromCookie(c.req.header("Cookie"));
  if (theme !== "system") {
    const prev = c.get("headDefaults") ?? {};
    const meta = [...(prev.meta ?? [])];
    // スマホのブラウザのバーの色。設定（void.config.ts）は紙の色なので、ダークを選んだときだけ上書きする
    if (theme === "dark") meta.push({ name: "theme-color", content: "#121211" });
    c.set("headDefaults", { ...prev, meta, htmlAttrs: { ...(prev.htmlAttrs ?? {}), "data-theme": theme } });
  }
  await next();
});
