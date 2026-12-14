// 画像に焼き込める文字。自由入力にすると荒らしの文字を載せられるので、決まった中から選ぶ
export const CAPTIONS = ["LGTM", "LGTM!", "LGTM!!", "SHIP IT", "APPROVED"] as const;
export type Caption = (typeof CAPTIONS)[number];

export function isCaption(v: unknown): v is Caption {
  return typeof v === "string" && (CAPTIONS as readonly string[]).includes(v);
}

// 大きな文字の下に添える小さな一行
export function subline(caption: Caption): string | null {
  return caption.startsWith("LGTM") ? "LOOKS GOOD TO ME" : null;
}

// ギャラリーで文字ごとに絞り込むときのまとまり。LGTM / LGTM! / LGTM!! は1つに数える
export const CAPTION_GROUPS = {
  lgtm: { label: "LGTM", captions: ["LGTM", "LGTM!", "LGTM!!"] },
  "ship-it": { label: "SHIP IT", captions: ["SHIP IT"] },
  approved: { label: "APPROVED", captions: ["APPROVED"] },
} as const satisfies Record<string, { label: string; captions: readonly Caption[] }>;
export type CaptionGroup = keyof typeof CAPTION_GROUPS;

export function isCaptionGroup(v: unknown): v is CaptionGroup {
  return typeof v === "string" && Object.hasOwn(CAPTION_GROUPS, v);
}
