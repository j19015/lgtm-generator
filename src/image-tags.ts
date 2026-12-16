// 画像のタグを決めて保存する（DB に触る側。語彙と決め方は src/tags.ts）
import { images, imageTags } from "@schema";
import { type BatchItem, db, eq, isNull } from "void/db";
import { photoCategories } from "./photos";
import { formatTags, type Tag, tagsFor } from "./tags";

/** images.tags と image_tags を同じ中身にそろえて書く（1 回の batch で、片方だけ変わることがないように） */
export async function setImageTags(imageId: string, tags: readonly Tag[]): Promise<void> {
  const formatted = formatTags(tags);
  const keys = formatted.trim() ? formatted.trim().split(" ") : [];
  const writes: [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]] = [
    db.update(images).set({ tags: formatted }).where(eq(images.id, imageId)),
    db.delete(imageTags).where(eq(imageTags.imageId, imageId)),
  ];
  if (keys.length) writes.push(db.insert(imageTags).values(keys.map((tag) => ({ tag, imageId }))));
  await db.batch(writes);
}

/**
 * タグをまだ決めていない画像（images.tags が null）に、古い順に limit 枚まで付ける。毎時の cron（crons/collect.ts）から呼ぶ。
 * Commons の写真は作品名とカテゴリから決め、投稿の画像はタグなし（空文字）にしておく（管理者が詳細ページで付ける）。
 * 索引 images_tags_pending は null の行だけを持つので、読む行は残りの分だけ
 */
export async function fillMissingTags(limit = 10): Promise<number> {
  const rows = await db
    .select({ id: images.id, source: images.source, sourceId: images.sourceId, sourceTitle: images.sourceTitle })
    .from(images)
    .where(isNull(images.tags))
    .orderBy(images.createdAt)
    .limit(limit)
    .all();
  if (rows.length === 0) return 0;
  const photoIds = rows.filter((r) => r.source === "wikimedia" && r.sourceId).map((r) => r.sourceId!);
  // Commons に届かないとき（例外）は、作品名だけで決めずに次の回へ回す（カテゴリが無いと猫の写真の多くを取りこぼすため）
  const categories = photoIds.length ? await photoCategories(photoIds) : new Map<string, string[]>();
  let done = 0;
  for (const r of rows) {
    if (r.source === "wikimedia") {
      const cats = r.sourceId ? categories.get(r.sourceId) : undefined;
      // Commons から消えた写真（undefined）は作品名だけで決める
      await setImageTags(r.id, tagsFor({ title: r.sourceTitle, categories: cats ?? [] }));
    } else {
      await setImageTags(r.id, []);
    }
    done++;
  }
  return done;
}
