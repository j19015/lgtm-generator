// 毎日 04:00（日本時間）に、決まったキーワードで Openverse から写真を選び、LGTM を数枚作る。
// ギャラリーが空のままにならないようにするためのもの。キーワードは日ごとに順番に変える。
import { env } from "cloudflare:workers";
import { defineScheduled } from "void";
import { CAPTIONS } from "../src/captions";
import { createFromOpenverse } from "../src/lgtm";
import { searchOpenverse } from "../src/openverse";

export const cron = "0 19 * * *";

const KEYWORDS = [
  "cat", "dog", "otter", "red panda", "owl", "penguin", "capybara", "hedgehog",
  "fox", "rabbit", "seal", "parrot", "mountain sunrise", "rocket launch", "coffee", "fireworks",
];
const PER_DAY = 4;

export default defineScheduled(async (controller) => {
  const day = Math.floor(controller.scheduledTime / 86_400_000);
  const keyword = KEYWORDS[day % KEYWORDS.length];
  const { results } = await searchOpenverse(keyword, 1 + (Math.floor(day / KEYWORDS.length) % 5));
  // 横長の写真のほうが 800x500 に切り抜いたときに崩れにくい
  const picks = results.filter((r) => (r.width ?? 0) >= (r.height ?? 0)).slice(0, PER_DAY);
  for (const [i, p] of picks.entries()) {
    try {
      await createFromOpenverse({
        openverseId: p.id,
        caption: CAPTIONS[i % 2], // LGTM と LGTM! を交互に
        createdBy: "cron",
        origin: (env as unknown as { SITE_URL: string }).SITE_URL,
      });
    } catch (err) {
      console.error(`[cron] failed for ${p.id}`, err);
    }
  }
});
