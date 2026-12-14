// 自動チェックの項目名と結果の型。画面（ブラウザ）からも読むので、Workers AI に触れるコードは置かない
export const CHECK_LABELS = {
  sexual: "性的な内容",
  violence: "暴力・流血",
  hate: "差別・嫌がらせ",
  face: "人の顔",
  ip: "キャラクター・ロゴ・商品",
  pii: "個人情報",
  watermark: "透かし・他人の作品",
} as const;

export type CheckId = keyof typeof CHECK_LABELS;
export type Kind = "photo" | "illustration" | "screenshot" | "meme" | "other";

export type Moderation =
  | {
      status: "ok" | "flagged" | "blocked";
      model: string;
      scores: Record<CheckId, number>;
      kind: Kind;
      // 要注意・拒否の理由（CheckId と、kind:screenshot など）
      reasons: string[];
      checkedAt: string;
    }
  | { status: "error"; model: string; error: string; checkedAt: string };

// 審査画面に出す日本語の理由
export function reasonLabel(reason: string): string {
  if (reason.startsWith("kind:")) return reason === "kind:screenshot" ? "スクリーンショット" : "ミーム・文字が中心";
  return CHECK_LABELS[reason as CheckId] ?? reason;
}
