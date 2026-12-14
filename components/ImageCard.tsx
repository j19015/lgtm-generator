import { Link } from "@void/react";
import { useState } from "react";
import type { PublicImage } from "../src/present";
import { copyMarkdown } from "./clipboard";
import { CopyStamp } from "./CopyStamp";

// ギャラリーの1枚。画像を押すと Markdown がコピーされる。詳細は下の行から
export function ImageCard({ image, priority = false }: { image: PublicImage; priority?: boolean }) {
  // コピーできた回数。変わるたびにスタンプを押し直す
  const [shot, setShot] = useState(0);
  async function copy() {
    if (await copyMarkdown(image)) setShot((n) => n + 1);
  }
  return (
    <figure className="card">
      <button
        type="button"
        className="card__hit"
        onClick={copy}
        aria-label={`${image.caption} の Markdown をコピー`}
        data-stamping={shot > 0 || undefined}
      >
        <img
          src={image.imageUrl}
          // 等倍の画面や狭い列では 400px の小さな画像で足りる。高精細の画面では 800px を選ぶ
          srcSet={`${image.thumbUrl} 400w, ${image.imageUrl} 800w`}
          sizes="(max-width: 720px) 100vw, (max-width: 1040px) 50vw, 400px"
          width={image.width}
          height={image.height}
          alt={image.caption}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
        />
        <span className="card__cta" aria-hidden="true">
          押すとコピー
        </span>
        <CopyStamp shot={shot} onDone={() => setShot(0)} />
      </button>
      <figcaption className="card__meta">
        <span className="card__credit">
          <span className="card__by">
            {image.uploader ? `by ${image.uploader.name ?? "—"}` : image.credit?.creator ? `Photo: ${image.credit.creator}` : "—"}
          </span>
          {image.credit?.license && <span className="card__license">{image.credit.license}</span>}
        </span>
        <Link href={`/p/${image.id}`} className="card__more">
          詳細
        </Link>
      </figcaption>
    </figure>
  );
}
