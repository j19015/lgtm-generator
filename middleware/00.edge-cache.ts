// 画像（/i/）と公開の読み取り API を、データセンターのキャッシュから返す（src/edge-cache.ts）。
// ログイン状態を調べる 02.viewer より前に置き、当たったときは D1 も R2 も読まない
import { defineMiddleware } from "void";
import { withEdgeCache } from "../src/edge-cache";

export default defineMiddleware(async (c, next) => {
  let rendered = false;
  const res = await withEdgeCache(c.req.raw, async () => {
    rendered = true;
    await next();
    return c.res;
  });
  if (res === c.res) return;
  // next() の後に返した Response は Hono に無視されるので、c.res を差し替える（外れたときの 304）
  if (rendered) c.res = res;
  else return res;
});
