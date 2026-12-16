import type { ImageStatus } from "../src/present";
import { useLang } from "./i18n";

const LABELS: Record<ImageStatus, { ja: string; en: string }> = {
  pending: { ja: "確認待ち", en: "In review" },
  published: { ja: "公開中", en: "Public" },
  // 確認は済んだが、ギャラリーには出さない（第2期 U5）
  unlisted: { ja: "リンクで共有", en: "Link only" },
  hidden: { ja: "非公開", en: "Hidden" },
  rejected: { ja: "見送り", en: "Declined" },
  deleted: { ja: "削除済み", en: "Deleted" },
};

// shareable: 確認待ちでも、リンクを知る人に見えている（限定公開）。同じ「確認待ち」でも、PR に貼れるかが違うので札を分ける（第2期 U12）
export function StatusBadge({ status, shareable = false }: { status: ImageStatus; shareable?: boolean }) {
  const lang = useLang();
  if (status === "pending" && shareable) {
    return <span className="badge badge--pending">{lang === "en" ? "In review · shared by link" : "確認待ち・リンクで共有中"}</span>;
  }
  return <span className={`badge badge--${status}`}>{LABELS[status]?.[lang] ?? status}</span>;
}
