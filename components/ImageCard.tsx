import { Link } from "@void/react";
import type { PublicImage } from "../src/present";
import { copyMarkdown } from "./clipboard";

// ギャラリーの1枚。画像を押すと Markdown がコピーされる。詳細は下の行から
export function ImageCard({ image, priority = false }: { image: PublicImage; priority?: boolean }) {
  return (
    <figure className="card">
      <button
        type="button"
        className="card__hit"
        onClick={() => copyMarkdown(image)}
        aria-label={`${image.caption} の Markdown をコピー`}
      >
        <img
          src={image.imageUrl}
          width={image.width}
          height={image.height}
          alt={image.caption}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
        />
        <span className="card__cta" aria-hidden="true">
          押すとコピー
        </span>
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
