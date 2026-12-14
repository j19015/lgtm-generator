// GET /indexnow-key.txt  IndexNow の鍵（src/indexnow.ts）。検索エンジンが、送り主がこのサイトの持ち主かを確かめるのに読む
import { defineHandler } from "void";
import { INDEXNOW_KEY } from "../src/indexnow";

export const GET = defineHandler((c) => c.text(INDEXNOW_KEY, 200, { "Cache-Control": "public, max-age=86400" }));
