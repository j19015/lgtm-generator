import type { ImageStatus } from "../src/present";

const LABELS: Record<ImageStatus, string> = {
  pending: "確認待ち",
  published: "公開中",
  hidden: "非公開",
  rejected: "見送り",
  deleted: "削除済み",
};

export function StatusBadge({ status }: { status: ImageStatus }) {
  return <span className={`badge badge--${status}`}>{LABELS[status] ?? status}</span>;
}
