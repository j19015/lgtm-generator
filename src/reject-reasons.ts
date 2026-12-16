// 見送った・消した理由（第2期 U20）。審査の画面で選び、投稿者の「自分の投稿」に出す。画面からも読むので DB に触らない
export const REJECT_REASONS = ["face", "others-work", "other"] as const;
export type RejectReason = (typeof REJECT_REASONS)[number] | "reported";

export function isRejectReason(v: unknown): v is (typeof REJECT_REASONS)[number] {
  return typeof v === "string" && (REJECT_REASONS as readonly string[]).includes(v);
}

export const REJECT_LABELS: Record<RejectReason, { ja: string; en: string }> = {
  face: { ja: "人の顔や、人・場所が分かる情報が写っている", en: "It shows a face, or information that identifies a person or place" },
  "others-work": { ja: "ほかの人の作品・キャラクター・ロゴに見える", en: "It looks like someone else’s work, a character, or a logo" },
  other: { ja: "そのほか、規約に合わない", en: "It doesn’t meet the terms for another reason" },
  reported: { ja: "公開後に報告を受け、確かめたうえで削除しました", en: "It was reported after publishing, and we removed it after checking" },
};
