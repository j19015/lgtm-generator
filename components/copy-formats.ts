// 詳細ページで選べるコピーの形式。最近の列で押したときも、最後にコピーした形式でコピーし直す（第2期 H20）
import { tr } from "./i18n";

export type CopyFormat = "md" | "md-img" | "html" | "url";

export function isCopyFormat(v: unknown): v is CopyFormat {
  return v === "md" || v === "md-img" || v === "html" || v === "url";
}

type Source = { caption: string; imageUrl: string; markdown: string };

export function formatText(format: CopyFormat, image: Source): string {
  switch (format) {
    case "md-img":
      return `![${image.caption}](${image.imageUrl})`;
    case "html":
      return `<img src="${image.imageUrl}" alt="${image.caption}" width="400">`;
    case "url":
      return image.imageUrl;
    default:
      return image.markdown;
  }
}

// 画面に出す形式の名前（フックの外でも使えるよう、いまのページの言語で選ぶ）
export function formatLabel(format: CopyFormat): string {
  switch (format) {
    case "md-img":
      return tr("Markdown（画像だけ）", "Markdown (image only)");
    case "html":
      return "HTML";
    case "url":
      return tr("画像の URL", "Image URL");
    default:
      return "Markdown";
  }
}
