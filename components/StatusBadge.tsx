import type { ImageStatus } from "../src/present";
import { useLang } from "./i18n";

const LABELS: Record<ImageStatus, { ja: string; en: string }> = {
  pending: { ja: "確認待ち", en: "In review" },
  published: { ja: "公開中", en: "Public" },
  hidden: { ja: "非公開", en: "Hidden" },
  rejected: { ja: "見送り", en: "Declined" },
  deleted: { ja: "削除済み", en: "Deleted" },
};

export function StatusBadge({ status }: { status: ImageStatus }) {
  const lang = useLang();
  return <span className={`badge badge--${status}`}>{LABELS[status]?.[lang] ?? status}</span>;
}
