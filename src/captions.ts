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
