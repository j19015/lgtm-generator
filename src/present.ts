// 画面・API・Chrome 拡張に返す形。DB の列をそのまま出さない（created_by などは内部用）
import type { images } from "@schema";
import { licenseLabel } from "./openverse";

type Row = typeof images.$inferSelect;

export type PublicImage = ReturnType<typeof present>;

export function present(r: Row, origin: string) {
  const imageUrl = `${origin}/i/${r.id}.webp`;
  const pageUrl = `${origin}/p/${r.id}`;
  return {
    id: r.id,
    caption: r.caption,
    imageUrl,
    pageUrl,
    width: r.width,
    height: r.height,
    // PR に貼る Markdown。画像を押すと詳細ページ（元画像のクレジットがある）に飛ぶ
    markdown: `[![${r.caption}](${imageUrl})](${pageUrl})`,
    credit:
      r.source === "openverse"
        ? {
            title: r.sourceTitle,
            creator: r.sourceCreator,
            creatorUrl: r.sourceCreatorUrl,
            sourceUrl: r.sourceUrl,
            license: licenseLabel(r.license, r.licenseVersion),
            licenseUrl: r.licenseUrl,
          }
        : null,
    copyCount: r.copyCount,
    createdAt: r.createdAt,
  };
}

export function originOf(url: string): string {
  return new URL(url).origin;
}
