// 読み上げ用の「誰の画像か」。投稿なら投稿した人、写真なら撮った人。
// 同じ文字の画像が多いので、カードやトップの列の読み上げの名前に入れて区別できるようにする（第2期 N13・H10）
import type { Lang } from "./i18n";

export type Credited = {
  credit?: { creator?: string | null } | null;
  uploader?: { name?: string | null } | null;
};

export function whoOf(image: Credited, lang: Lang): string | null {
  if (lang === "en") {
    if (image.uploader) return `uploaded by ${image.uploader.name ?? "unnamed"}`;
    return image.credit?.creator ? `photo: ${image.credit.creator}` : null;
  }
  if (image.uploader) return `投稿: ${image.uploader.name ?? "名前なし"}`;
  return image.credit?.creator ? `写真: ${image.credit.creator}` : null;
}
