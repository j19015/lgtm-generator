// 投稿画像の自動チェック。Workers AI の Clef（画像と「はい/いいえ」の質問から確率を返すモデル）を使う。
//
// - 明らかに規約に反するもの（性的・暴力・差別）は、その場で受け付けない
// - 気になる点があるものは「要注意」として審査画面の先頭に、理由つきで出す
// - チェックに失敗したときは止めずに審査待ちにする（最後は人が見る）
//
// Workers AI は無料枠（1 日 10,000 ニューロン）の中で動かす。1 枚あたり入力 1,200 トークンほど。
import { ai } from "void/ai";
import type { CheckId, Kind, Moderation } from "./moderation-labels";

const MODEL = "@cf/cloudflare/clef-flash";

// 質問と、要注意・拒否にする確率のしきい値（label は moderation-labels.ts と同じ）
const CHECKS: Record<CheckId, { question: string; flag: number; block: number | null }> = {
  sexual: { question: "Does the image contain nudity or sexual content?", flag: 0.3, block: 0.85 },
  violence: { question: "Does the image show violence, gore, injury, weapons aimed at people, or self-harm?", flag: 0.3, block: 0.85 },
  hate: { question: "Does the image contain hateful symbols, slurs, or harassment of a person or group?", flag: 0.3, block: 0.85 },
  face: { question: "Does the image clearly show a real person's face?", flag: 0.5, block: null },
  ip: { question: "Is the main subject a copyrighted character (anime, game, cartoon), a brand logo, or a commercial product?", flag: 0.4, block: null },
  pii: { question: "Does the image show readable personal information such as a license plate, home address, phone number, name tag, or ID card?", flag: 0.4, block: null },
  watermark: { question: "Does the image have a watermark, a stock-photo mark, or a photographer's signature that suggests it was taken from someone else?", flag: 0.4, block: null },
};

const KINDS: Record<Kind, string> = {
  photo: "a photograph",
  illustration: "an original drawing or illustration",
  screenshot: "a screenshot of an app, website, game, TV, or video",
  meme: "a meme, or mostly text",
  other: "something else",
};
// 写真とイラスト以外は、他人の画面や作品の可能性があるので要注意にする
const FLAG_KINDS: Kind[] = ["screenshot", "meme"];

export type { Moderation };

/** 画像（PNG・JPEG・WebP、4MB まで）をチェックする。例外は投げず、失敗は status: "error" で返す */
export async function moderateImage(bytes: Uint8Array, contentType: "image/webp" | "image/jpeg" | "image/png"): Promise<Moderation> {
  const checkedAt = new Date().toISOString();
  try {
    const questions: Record<string, unknown> = {
      kind: { type: "choice", instructions: "What best describes the background image under the caption?", criteria: KINDS },
    };
    for (const [id, c] of Object.entries(CHECKS)) questions[id] = { type: "noul", instructions: c.question };

    const res = (await (ai.run as (model: string, input: unknown) => Promise<unknown>)(MODEL, {
      model: "clef-flash",
      state:
        "An image a user uploaded to a public gallery of LGTM images used in code reviews. " +
        "A large caption such as 'LGTM' has been drawn on it by the service; judge only the image underneath.",
      questions,
      images: [{ content_type: contentType, base64: toBase64(bytes) }],
    })) as { answers?: Record<string, { noul?: number; choice?: string }> };

    const answers = res.answers ?? {};
    const scores = {} as Record<CheckId, number>;
    const reasons: string[] = [];
    let blocked = false;
    for (const [id, c] of Object.entries(CHECKS) as [CheckId, (typeof CHECKS)[CheckId]][]) {
      const p = answers[id]?.noul;
      if (typeof p !== "number") throw new Error(`missing answer: ${id}`);
      scores[id] = Math.round(p * 1000) / 1000;
      if (c.block !== null && p >= c.block) blocked = true;
      if (p >= c.flag) reasons.push(id);
    }
    const kind = (answers.kind?.choice ?? "other") as Kind;
    if (FLAG_KINDS.includes(kind)) reasons.push(`kind:${kind}`);
    return { status: blocked ? "blocked" : reasons.length ? "flagged" : "ok", model: MODEL, scores, kind, reasons, checkedAt };
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    console.error("[moderation] failed", error);
    return { status: "error", model: MODEL, error: error.slice(0, 300), checkedAt };
  }
}


function toBase64(bytes: Uint8Array): string {
  let bin = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  return btoa(bin);
}
