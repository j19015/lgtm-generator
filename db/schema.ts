import { sql } from "void/db";
import { index, integer, sqliteTable, text, uniqueIndex } from "void/schema-d1";
import { searchTextSql } from "../src/search-text";

// LGTM 画像。本体（WebP）は R2 の images/<id>.webp に置く。
// source が wikimedia のものは、元画像のクレジットとライセンスを必ず持つ（CC の表示義務のため）。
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
    // wikimedia: Wikimedia Commons の写真から作った / upload: 利用者の投稿（ステップ2で使う）
    source: text("source").notNull(),
    sourceId: text("source_id"),
    sourceTitle: text("source_title"),
    sourceCreator: text("source_creator"),
    sourceCreatorUrl: text("source_creator_url"),
    sourceUrl: text("source_url"),
    // 表示用のライセンス名（CC BY 4.0 など）
    license: text("license"),
    licenseUrl: text("license_url"),
    // unlisted: 確認は済んだが、投稿者がギャラリーに出さないことを選んだ（リンクを知る人だけ。第2期 U5）
    // pending: 投稿の審査待ち（投稿者と管理者だけが見られる）
    // published: 一覧に出る / hidden: 通報が重なった、または管理者が隠した / rejected: 審査で断った
    status: text("status").notNull().default("published"),
    copyCount: integer("copy_count").notNull().default(0),
    reportCount: integer("report_count").notNull().default(0),
    // 作った人。IP をソルト付きでハッシュした値、cron（自動で集めたもの）、user:<ユーザー ID>（投稿）
    createdBy: text("created_by").notNull(),
    // 投稿した人（source が upload のとき）。名前は投稿した時点の GitHub の表示名を写しておく
    uploaderId: text("uploader_id"),
    uploaderName: text("uploader_name"),
    // 投稿時に同意した利用規約の版（src/terms.ts の TERMS_VERSION）
    termsVersion: text("terms_version"),
    reviewedAt: text("reviewed_at"),
    // 投稿時の自動チェック（src/moderation.ts）。ok / flagged / blocked / error。チェックしていないものは null
    aiStatus: text("ai_status"),
    // チェックの中身（確率と理由）を JSON で
    aiResult: text("ai_result"),
    createdAt: text("created_at").notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
    // 投稿者がギャラリーに出すことを選んだか（第2期 U5）。0 なら確認が済んでも「unlisted」（リンクを知る人だけ）にする
    listed: integer("listed").notNull().default(1),
    // 見送った・消した理由（第2期 U20）。face / others-work / other / reported（公開後に報告を受けて消した）。src/reject-reasons.ts
    rejectReason: text("reject_reason"),
    // 検索で比べる文字列（src/search-text.ts）。読むときに計算する生成列で、保存はしない
    // タグ（src/tags.ts の決まった語）。" cat cute animal " の形（前後と間に空白）。表示と検索欄の言葉に使い、
    // タグでの絞り込みは image_tags の索引で引く。null はまだ決めていない（毎時の cron が埋める）、空文字はタグなし
    tags: text("tags"),
    searchText: text("search_text").generatedAlwaysAs(sql.raw(searchTextSql()), { mode: "virtual" }),
  },
  (t) => [
    index("images_status_created").on(t.status, t.createdAt),
    // よく使われている順（ギャラリーの既定）。コピー数が同じものは新しい順に並べるので、作った日時まで索引に入れる
    // （入れないと、同じコピー数の画像をすべて読んで並べ直す。0 回の画像は毎時増える）
    index("images_status_copies_created").on(t.status, t.copyCount, t.createdAt),
    index("images_created_by").on(t.createdBy, t.createdAt),
    index("images_uploader").on(t.uploaderId, t.createdAt),
    // タグをまだ決めていない画像（毎時の cron が少しずつ埋める）。決まった行は索引から外れるので、探すときに読むのは残りだけ
    index("images_tags_pending").on(t.createdAt).where(sql`tags IS NULL`),
    // 同じ元画像・同じ文字の LGTM を二重に作らない
    uniqueIndex("images_source_caption").on(t.source, t.sourceId, t.caption),
  ],
);

// タグでの絞り込み用（images.tags と同じ中身を 1 タグ 1 行に）。ギャラリーの ?tag=cat はこの表の索引から引き、
// 公開中の画像をすべて読まずに済ませる。書き換えは src/image-tags.ts の setImageTags() だけで行い、images.tags とそろえる
export const imageTags = sqliteTable(
  "image_tags",
  {
    tag: text("tag").notNull(),
    imageId: text("image_id").notNull(),
  },
  (t) => [uniqueIndex("image_tags_tag_image").on(t.tag, t.imageId), index("image_tags_image").on(t.imageId)],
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
  (t) => [
    uniqueIndex("reports_image_reporter").on(t.imageId, t.reporterHash),
    // サイト全体の 24 時間の通報数を数える（routes/api/images/[id]/report.ts）。読む行を直近の分だけにする
    index("reports_created").on(t.createdAt),
  ],
);

// コピーを数えた印（第2期 H15）。同じ人（IP のソルト付きハッシュ）が同じ画像をコピーしても、1 日 1 回だけ数える。
// 毎日同じお気に入りを貼る人や、くり返し呼んで順位を上げる人で「よく使われている」が偏らないように。
// day は日本時間の日付（YYYY-MM-DD）。2 日より前の行は毎時の cron（crons/collect.ts）が消す
export const copyMarks = sqliteTable(
  "copy_marks",
  {
    day: text("day").notNull(),
    clientHash: text("client_hash").notNull(),
    imageId: text("image_id").notNull(),
  },
  (t) => [uniqueIndex("copy_marks_day_client_image").on(t.day, t.clientHash, t.imageId)],
);

// 週ごとのコピー数（週間ランキング、/ranking）。images.copy_count と同じく、1 日 1 回の判定（copy_marks）を通ったコピーだけを足す。
// week は日本時間の月曜の日付（src/week.ts）。images.copy_count は累計で時刻を持たないので、週の分はここに分けて持つ。
// ランキングは (week, copies, image_id) の索引を上から読むので、読む行は上位の数だけ。同じ回数の並びも索引で決まり、開くたびに変わらない。
// 古い週も見返せるよう消さない（1 週で多くて画像の数だけの小さな行）
export const copyWeeks = sqliteTable(
  "copy_weeks",
  {
    week: text("week").notNull(),
    imageId: text("image_id").notNull(),
    copies: integer("copies").notNull().default(0),
  },
  (t) => [uniqueIndex("copy_weeks_week_image").on(t.week, t.imageId), index("copy_weeks_week_copies").on(t.week, t.copies, t.imageId)],
);

// 経路ごと・日ごとのコピー数（利用状況を見るため。画面には出さない）。images.copy_count と同じく、1 日 1 回の判定（copy_marks）を通ったコピーだけを足す。
// day は日本時間の日付、source は src/copy-source.ts の site / ext / ext-zip / other。1 日に多くて 4 行なので消さない
export const copySources = sqliteTable(
  "copy_sources",
  {
    day: text("day").notNull(),
    source: text("source").notNull(),
    copies: integer("copies").notNull().default(0),
  },
  (t) => [uniqueIndex("copy_sources_day_source").on(t.day, t.source)],
);

// 投稿を止めた人（第2期 U18）。規約の「繰り返した人は投稿できなくすることがある」のため。管理者が審査の画面から足す
export const blockedUploaders = sqliteTable("blocked_uploaders", {
  userId: text("user_id").primaryKey(),
  createdAt: text("created_at").notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
});
