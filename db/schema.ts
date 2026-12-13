import { sql } from "void/db";
import { index, integer, sqliteTable, text, uniqueIndex } from "void/schema-d1";

// LGTM 画像。本体（WebP）は R2 の images/<id>.webp に置く。
// source が openverse のものは、元画像のクレジットとライセンスを必ず持つ（CC の表示義務のため）。
export const images = sqliteTable(
  "images",
  {
    id: text("id").primaryKey(),
    r2Key: text("r2_key").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    bytes: integer("bytes").notNull(),
    // 画像に焼き込んだ文字（LGTM など）
    caption: text("caption").notNull(),
    // openverse: Openverse の CC 画像から作った / upload: 利用者の投稿（ステップ2で使う）
    source: text("source").notNull(),
    sourceId: text("source_id"),
    sourceTitle: text("source_title"),
    sourceCreator: text("source_creator"),
    sourceCreatorUrl: text("source_creator_url"),
    sourceUrl: text("source_url"),
    license: text("license"),
    licenseVersion: text("license_version"),
    licenseUrl: text("license_url"),
    // published: 一覧に出る / hidden: 通報が重なった、または管理者が隠した
    status: text("status").notNull().default("published"),
    copyCount: integer("copy_count").notNull().default(0),
    reportCount: integer("report_count").notNull().default(0),
    // 作った人。IP をソルト付きでハッシュした値か、cron（自動で集めたもの）
    createdBy: text("created_by").notNull(),
    createdAt: text("created_at").notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (t) => [
    index("images_status_created").on(t.status, t.createdAt),
    index("images_status_copies").on(t.status, t.copyCount),
    index("images_created_by").on(t.createdBy, t.createdAt),
    // 同じ元画像・同じ文字の LGTM を二重に作らない
    uniqueIndex("images_source_caption").on(t.source, t.sourceId, t.caption),
  ],
);

// 通報。同じ人が同じ画像を何度押しても1件として数える
export const reports = sqliteTable(
  "reports",
  {
    imageId: text("image_id").notNull(),
    reporterHash: text("reporter_hash").notNull(),
    reason: text("reason"),
    createdAt: text("created_at").notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (t) => [uniqueIndex("reports_image_reporter").on(t.imageId, t.reporterHash)],
);
