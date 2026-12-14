// LGTM 画像を作って R2 と D1 に保存する。Web の「つくる」「投稿」と、cron から呼ぶ。
import { env as workerEnv } from "cloudflare:workers";
import { images } from "@schema";
import { and, db, eq } from "void/db";
import { storage } from "void/storage";
import { type Caption, subline } from "./captions";
import { newId } from "./ids";
import { type Moderation, moderateImage } from "./moderation";
import { getPhoto } from "./photos";
import { deleteImageFiles, putThumb } from "./thumbs";

// Images binding（void.config.ts の cloudflare.images）。cron からも使うので Worker の env から取る
const images_ = () => (workerEnv as unknown as { IMAGES: ImagesBinding }).IMAGES;

// 出力の大きさ。GitHub のコメント欄で横幅いっぱいにしても荒れず、1枚 100KB 前後に収まる
export const OUT_W = 800;
export const OUT_H = 500;
const SOURCE = "wikimedia";
// 元画像の上限。幅 1600px の縮小版を取るので、ふつうは 1MB 前後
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

// 投稿できる画像。元の画像は保存せず、800x500 の WebP に作り直したものだけを残す
// （WebP への変換で EXIF の位置情報なども落ちる）
export const UPLOAD_MAX_BYTES = 8 * 1024 * 1024;
const UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp"];
const UPLOAD_MIN_W = 400;
const UPLOAD_MIN_H = 250;

/**
 * 利用者が投稿した画像に文字を焼き込み、審査待ち（pending）で保存する。
 * 公開は管理者が /admin で認めてから。
 * 保存の前に Workers AI で自動チェックし、明らかに規約に反するものは保存せずに断る。
 */
export async function createFromUpload(opts: {
  file: File;
  caption: Caption;
  uploaderId: string;
  uploaderName: string;
  termsVersion: string;
  origin: string;
}): Promise<{ id: string }> {
  if (opts.file.size > UPLOAD_MAX_BYTES) throw new GenerateError(413, "画像は 8MB までです");
  const original = new Uint8Array(await opts.file.arrayBuffer());
  if (original.byteLength === 0) throw new GenerateError(400, "画像を選んでください");

  // 拡張子や Content-Type ではなく、中身を Images に読ませて確かめる
  let info: ImageInfoResponse;
  try {
    info = await images_().info(toStream(original));
  } catch {
    throw new GenerateError(400, "画像として読み込めませんでした");
  }
  if (!UPLOAD_TYPES.includes(info.format) || !("width" in info)) {
    throw new GenerateError(400, "JPEG・PNG・WebP の画像を選んでください");
  }
  if (info.width < UPLOAD_MIN_W || info.height < UPLOAD_MIN_H) {
    throw new GenerateError(400, `小さすぎます。${UPLOAD_MIN_W}×${UPLOAD_MIN_H} 以上の画像を選んでください`);
  }

  const webp = await render(original, opts.caption, opts.origin);
  // 文字を載せた後の 800x500 を見せる（小さく、EXIF も無い）。ローカル開発では Workers AI を使わない
  const check: Moderation | null = import.meta.env.DEV ? null : await moderateImage(webp, "image/webp");
  if (check?.status === "blocked") {
    // 画像は保存しない（違法な画像を手元に残さないため）。記録だけ残し、1 日の投稿枚数にも数える
    await db.insert(images).values({
      id: newId(),
      r2Key: "",
      width: 0,
      height: 0,
      bytes: 0,
      caption: opts.caption,
      source: "upload",
      status: "rejected",
      createdBy: `user:${opts.uploaderId}`,
      uploaderId: opts.uploaderId,
      uploaderName: opts.uploaderName.slice(0, 100),
      termsVersion: opts.termsVersion,
      aiStatus: check.status,
      aiResult: JSON.stringify(check),
      reviewedAt: new Date().toISOString(),
    });
    throw new GenerateError(422, "利用規約に合わない可能性が高いため、受け付けられませんでした");
  }

  const id = newId();
  const key = `images/${id}.webp`;
  await storage.put(key, webp, { httpMetadata: { contentType: "image/webp" } });
  // 一覧用の小さな画像も一緒に作る（Images の変換を 1 回使う）。作れなくても先へ進む（配信が元の画像で代わりにする）
  await putThumb(key, webp);
  try {
    await db.insert(images).values({
      aiStatus: check?.status ?? null,
      aiResult: check ? JSON.stringify(check) : null,
      id,
      r2Key: key,
      width: OUT_W,
      height: OUT_H,
      bytes: webp.byteLength,
      caption: opts.caption,
      source: "upload",
      status: "pending",
      createdBy: `user:${opts.uploaderId}`,
      uploaderId: opts.uploaderId,
      uploaderName: opts.uploaderName.slice(0, 100),
      termsVersion: opts.termsVersion,
    });
  } catch (err) {
    await deleteImageFiles(key);
    throw err;
  }
  return { id };
}

/**
 * Wikimedia Commons の写真に文字を焼き込み、保存する。
 * 同じ元画像・同じ文字のものが既にあれば、作らずにその ID を返す。
 */
export async function createFromPhoto(opts: {
  photoId: string;
  caption: Caption;
  createdBy: string;
  origin: string;
  // 新しく作ってよいか（既にあるものを返すときは呼ばない）。全体の 1 日の上限を確かめるのに使う
  canCreate?: () => Promise<boolean>;
}): Promise<Created> {
  const existing = await db
    .select({ id: images.id })
    .from(images)
    .where(and(eq(images.source, SOURCE), eq(images.sourceId, opts.photoId), eq(images.caption, opts.caption)))
    .get();
  if (existing) return { id: existing.id, existed: true };
  if (opts.canCreate && !(await opts.canCreate())) {
    throw new GenerateError(429, "今日はたくさん作られたため、新しく作るのを止めています。ギャラリーの画像を使うか、明日またどうぞ");
  }

  // ライセンスとクレジットは、画面から送られた値ではなく Commons から取り直す。
  // getPhoto は使えないライセンスの写真には null を返す
  const photo = await getPhoto(opts.photoId);
  if (!photo) throw new GenerateError(400, "この写真はライセンスの都合で使えません");

  const src = await fetch(photo.downloadUrl, {
    headers: { "User-Agent": "lgtm-generator/1.0 (https://github.com/j19015/lgtmkit)" },
  });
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
  // 一覧用の小さな画像も一緒に作る（Images の変換を 1 回使う）。作れなくても先へ進む（配信が元の画像で代わりにする）
  await putThumb(key, webp);

  try {
    await db.insert(images).values({
      id,
      r2Key: key,
      width: OUT_W,
      height: OUT_H,
      bytes: webp.byteLength,
      caption: opts.caption,
      source: SOURCE,
      sourceId: photo.id,
      sourceTitle: photo.title,
      sourceCreator: photo.creator,
      sourceCreatorUrl: photo.creatorUrl,
      sourceUrl: photo.sourceUrl,
      license: photo.license,
      licenseUrl: photo.licenseUrl,
      createdBy: opts.createdBy,
    });
  } catch (err) {
    // 同時に同じものを作ったとき（unique 制約）は、先にできた方を使う
    await deleteImageFiles(key);
    const again = await db
      .select({ id: images.id })
      .from(images)
      .where(and(eq(images.source, SOURCE), eq(images.sourceId, photo.id), eq(images.caption, opts.caption)))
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
