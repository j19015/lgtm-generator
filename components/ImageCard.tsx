import { Link } from "@void/react";
import { type MouseEvent, useState } from "react";
import type { PublicImage } from "../src/present";
import { copyMarkdown } from "./clipboard";
import { CopyStamp } from "./CopyStamp";
import { FavoriteButton } from "./FavoriteButton";
import { localePath, useLang } from "./i18n";
import { whoOf } from "./who";
import "./image-card.css";

// ギャラリーの1枚。画像を押すと Markdown がコピーされる。詳細は下の行から
// favorited: サーバーが Cookie で知っているお気に入りの状態（第2期 H17）
// used: 最近コピーした画像か。同じ画像を続けて貼らないよう、小さな印を付ける（第2期 H14）
export function ImageCard({
  image,
  priority = false,
  favorited = false,
  used = false,
}: {
  image: PublicImage;
  priority?: boolean;
  favorited?: boolean;
  used?: boolean;
}) {
  // コピーできた回数。変わるたびにスタンプを押し直す
  const [shot, setShot] = useState(0);
  const lang = useLang();
  const en = lang === "en";
  const by = whoOf(image, lang) ?? (en ? "unknown author" : "作者不明");
  async function copy(e: MouseEvent) {
    // React が動き始めた直後は、ページの頭のスクリプト（src/early-copy.ts）が先にコピーしていることがある。二重にしない
    if (e.defaultPrevented) return;
    if (await copyMarkdown(image)) setShot((n) => n + 1);
  }
  return (
    <figure className="card">
      <button
        type="button"
        className="card__hit"
        onClick={copy}
        // 同じ文字の画像が多いので、読み上げで区別できるよう撮った人・投稿した人も名前に入れる
        aria-label={en ? `Copy the Markdown for ${image.caption} (${by})` : `${image.caption}（${by}）の Markdown をコピー`}
        // JS が動く前に押されたときは、ページの頭の小さなスクリプト（src/early-copy.ts）がこの値をコピーする
        data-md={image.markdown}
        data-stamping={shot > 0 || undefined}
      >
        <img
          src={image.imageUrl}
          // 等倍の画面や狭い列では 400px の小さな画像で足りる。高精細の画面では 800px を選ぶ
          srcSet={`${image.thumbUrl} 400w, ${image.imageUrl} 800w`}
          sizes="(max-width: 720px) 100vw, (max-width: 1040px) 50vw, 400px"
          width={image.width}
          height={image.height}
          // 名前はボタンが持っているので、画像は読み上げない
          alt=""
          loading={priority ? "eager" : "lazy"}
          decoding="async"
        />
        <span className="card__cta" aria-hidden="true">
          {en ? "Copy" : "押すとコピー"}
        </span>
        <CopyStamp shot={shot} onDone={() => setShot(0)} />
      </button>
      <figcaption className="card__meta">
        <span className="card__credit">
          <span className="card__by">
            {image.uploader
              ? `${en ? "Uploaded by" : "投稿:"} ${image.uploader.name ?? "—"}`
              : image.credit?.creator
                ? `${en ? "Photo:" : "写真:"} ${image.credit.creator}`
                : "—"}
          </span>
          {image.credit?.license && <span className="card__license">{image.credit.license}</span>}
        </span>
        <span className="card__actions">
          {used && (
            <span className="card__used" title={en ? "You copied this recently" : "最近コピーした画像です"}>
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.3" />
                <path d="M8 4.6V8l2.3 1.5" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span className="sr-only">{en ? "Recently copied" : "最近コピー済み"}</span>
            </span>
          )}
          <FavoriteButton image={image} variant="card" initialOn={favorited} label={en ? `Favorite ${image.caption} (${by})` : `${image.caption}（${by}）をお気に入り`} />
          <Link
            href={localePath(lang, `/p/${image.id}` as const)}
            className="card__more"
            aria-label={en ? `Details of ${image.caption} (${by})` : `${image.caption}（${by}）の詳細`}
          >
            {en ? "Details" : "詳細"}
          </Link>
        </span>
      </figcaption>
    </figure>
  );
}
