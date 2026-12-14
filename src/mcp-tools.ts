// MCP のツールが使う画像の検索（src/mcp.ts の SearchDeps）。公開中の画像だけを返す
import { images } from "@schema";
import { and, db, eq, sql, type SQL } from "void/db";
import type { SearchDeps } from "./mcp";
import { present } from "./present";

export function imageSearch(origin: string): SearchDeps {
  return {
    async find({ query, caption, limit }) {
      const conds: SQL[] = [eq(images.status, "published")];
      if (caption) conds.push(eq(images.caption, caption));
      if (query) {
        // 写真の題名（Commons のファイル名）に部分一致。% と _ は文字として扱う
        const pattern = `%${query.toLowerCase().replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
        conds.push(sql`lower(${images.sourceTitle}) LIKE ${pattern} ESCAPE '\\'`);
      }
      const rows = await db
        .select()
        .from(images)
        .where(and(...conds))
        .orderBy(sql`RANDOM()`)
        .limit(limit);
      return rows.map((r) => present(r, origin));
    },
  };
}
