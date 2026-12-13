// LGTM 画像を作って R2 と D1 に保存する。Web の「つくる」と、毎日の cron の両方から呼ぶ。
import { env as workerEnv } from "cloudflare:workers";
import { images } from "@schema";
import { and, db, eq } from "void/db";
import { storage } from "void/storage";
import { type Caption, subline } from "./captions";
import { newId } from "./ids";
import { getOpenverseImage, isAllowedLicense } from "./openverse";

// Images binding（void.config.ts の cloudflare.images）。cron からも使うので Worker の env から取る
const images_ = () => (workerEnv as unknown as { IMAGES: ImagesBinding }).IMAGES;

// 出力の大きさ。GitHub のコメント欄で横幅いっぱいにしても荒れず、1枚 100KB 前後に収まる
export const OUT_W = 800;
export const OUT_H = 500;
// 元画像の上限。Openverse の "large" でも多くは数 MB に収まる
const MAX_SOURCE_BYTES = 20 * 1024 * 1024;

export class GenerateError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

type Created = { id: string; existed: boolean };

/**
 * Openverse の画像に文字を焼き込み、保存する。
 * 同じ元画像・同じ文字のものが既にあれば、作らずにその ID を返す。
 */
export async function createFromOpenverse(opts: {
  openverseId: string;
  caption: Caption;
  createdBy: string;
  origin: string;
}): Promise<Created> {
  const existing = await db
    .select({ id: images.id })
    .from(images)
    .where(and(eq(images.source, "openverse"), eq(images.sourceId, opts.openverseId), eq(images.caption, opts.caption)))
    .get();
  if (existing) return { id: existing.id, existed: true };

  // ライセンスとクレジットは、画面から送られた値ではなく Openverse から取り直す
  const ov = await getOpenverseImage(opts.openverseId);
  if (!ov) throw new GenerateError(404, "元の画像が見つかりませんでした");
  if (!isAllowedLicense(ov.license) || ov.mature) {
    throw new GenerateError(400, "この画像はライセンスの都合で使えません");
  }

  const src = await fetch(ov.url, { headers: { "User-Agent": "lgtm-generator/1.0" } });
  const type = src.headers.get("Content-Type") ?? "";
  if (!src.ok || !src.body || !type.startsWith("image/")) {
    throw new GenerateError(502, "元の画像を取得できませんでした");
  }

  const len = Number(src.headers.get("Content-Length") ?? 0);
  if (len > MAX_SOURCE_BYTES) throw new GenerateError(413, "元の画像が大きすぎます");
  const original = new Uint8Array(await src.arrayBuffer());
  if (original.byteLength > MAX_SOURCE_BYTES) throw new GenerateError(413, "元の画像が大きすぎます");

  const webp = await render(original, opts.caption, opts.origin);
  const id = newId();
  const key = `images/${id}.webp`;
  await storage.put(key, webp, { httpMetadata: { contentType: "image/webp" } });

  try {
    await db.insert(images).values({
      id,
      r2Key: key,
      width: OUT_W,
      height: OUT_H,
      bytes: webp.byteLength,
      caption: opts.caption,
      source: "openverse",
      sourceId: ov.id,
      sourceTitle: ov.title,
      sourceCreator: ov.creator,
      sourceCreatorUrl: ov.creator_url,
      sourceUrl: ov.foreign_landing_url,
      license: ov.license.toLowerCase(),
      licenseVersion: ov.license_version,
      licenseUrl: ov.license_url,
      createdBy: opts.createdBy,
    });
  } catch (err) {
    // 同時に同じものを作ったとき（unique 制約）は、先にできた方を使う
    await storage.delete(key);
    const again = await db
      .select({ id: images.id })
      .from(images)
      .where(and(eq(images.source, "openverse"), eq(images.sourceId, ov.id), eq(images.caption, opts.caption)))
      .get();
    if (again) return { id: again.id, existed: true };
    throw err;
  }
  return { id, existed: false };
}

/**
 * 写真を 800x500 に切り抜き、少し暗くしてから中央に大きく文字を載せる。
 * 文字の縁取りは Images にないので、ぼかした黒い文字を下に敷いて読みやすくする。
 */
async function render(original: Uint8Array<ArrayBuffer>, caption: Caption, origin: string): Promise<Uint8Array> {
  const font = { url: `${origin}/fonts/Anton-Regular.ttf` };
  const size = caption.length <= 4 ? 220 : caption.length <= 6 ? 190 : 150;
  const base = images_().input(toStream(original)).transform({
    width: OUT_W,
    height: OUT_H,
    fit: "cover",
    gravity: "auto",
    brightness: 0.82,
  });

  let out: ImageTransformer;
  try {
    out = base
      .draw(images_().text(caption, { font, size, color: "rgba(0,0,0,0.55)" }).transform({ blur: 18 }))
      .draw(images_().text(caption, { font, size, color: "#ffffff" }));
    const sub = subline(caption);
    if (sub) {
      out = out.draw(images_().text(sub, { font, size: 26, color: "rgba(255,255,255,0.88)" }), { bottom: 34 });
    }
    const result = await out.output({ format: "image/webp", quality: 82 });
    return new Uint8Array(await new Response(result.image()).arrayBuffer());
  } catch (err) {
    // ローカルの Images シミュレーターは text()/draw() を持たない。開発中は文字なしで保存して先へ進める
    if (import.meta.env.DEV) {
      console.warn("[lgtm] text overlay is unavailable in local dev; saving the photo without text");
      const result = await images_().input(toStream(original))
        .transform({ width: OUT_W, height: OUT_H, fit: "cover" })
        .output({ format: "image/webp" });
      return new Uint8Array(await new Response(result.image()).arrayBuffer());
    }
    throw err;
  }
}

function toStream(bytes: Uint8Array<ArrayBuffer>): ReadableStream<Uint8Array> {
  return new Response(bytes).body as ReadableStream<Uint8Array>;
}
