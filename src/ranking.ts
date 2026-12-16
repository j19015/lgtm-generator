// 週間ランキング（/ranking）の読み取り。その週にコピーされた回数（copy_weeks）の多い順に、公開中の画像だけを並べる。
// (week, copies, image_id) の索引を上から読み、公開中の画像を主キーで引くので、読む行は上位の数とその前後だけ
import { copyWeeks, images } from "@schema";
import { and, db, desc, eq } from "void/db";
import { present } from "./present";

export const RANKING_SIZE = 10;

export type RankedImage = ReturnType<typeof present> & { rank: number; weekCopies: number };

export async function weeklyRanking(week: string, origin: string, size = RANKING_SIZE): Promise<RankedImage[]> {
  const rows = await db
    .select({ image: images, copies: copyWeeks.copies })
    .from(copyWeeks)
    .innerJoin(images, eq(images.id, copyWeeks.imageId))
    .where(and(eq(copyWeeks.week, week), eq(images.status, "published")))
    .orderBy(desc(copyWeeks.copies), desc(copyWeeks.imageId))
    .limit(size);
  // 同じ回数は同じ順位にする（1, 2, 2, 4 …）。同じ回数の中は画像 ID の逆順（索引を逆から読む順）で、開くたびに変わらない
  return rows.map((r) => ({
    ...present(r.image, origin),
    weekCopies: r.copies,
    rank: rows.findIndex((x) => x.copies === r.copies) + 1,
  }));
}
