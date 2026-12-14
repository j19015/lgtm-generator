import { Link, useRouter } from "@void/react";
import { useState } from "react";
import { copyMarkdown, toast } from "../components/clipboard";
import { ImageCard } from "../components/ImageCard";
import type { PublicImage } from "../src/present";
import type { Props } from "./index.server";

export default function Gallery({ sort, seed, images, hasMore }: Props) {
  const router = useRouter();
  const [list, setList] = useState<PublicImage[]>(images);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(hasMore);
  const [loading, setLoading] = useState(false);

  // 並び順を切り替えたとき・シャッフルし直したとき（ページの props が変わったとき）に一覧を差し替える
  const view = `${sort}:${seed ?? ""}`;
  const [shownView, setShownView] = useState(view);
  if (shownView !== view) {
    setShownView(view);
    setList(images);
    setPage(1);
    setMore(hasMore);
  }

  async function loadMore() {
    setLoading(true);
    try {
      const seedParam = seed === null ? "" : `&seed=${seed}`;
      const res = await fetch(`/api/images?sort=${sort}${seedParam}&page=${page + 1}`);
      const data = (await res.json()) as { images: PublicImage[]; nextPage: number | null };
      setList((prev) => [...prev, ...data.images]);
      setPage(page + 1);
      setMore(data.nextPage !== null);
    } catch {
      toast("読み込めませんでした", "error");
    } finally {
      setLoading(false);
    }
  }

  // 押すたびに新しい種で並べ直す。URL に種が残るので、戻る・共有でも同じ並びになる
  function shuffle() {
    const next = 1 + Math.floor(Math.random() * 2147483646);
    router.visit(`/?sort=random&seed=${next}`);
  }

  async function copyRandom() {
    const res = await fetch("/api/images/random");
    if (!res.ok) return toast("まだ画像がありません", "error");
    const { image } = (await res.json()) as { image: PublicImage };
    await copyMarkdown(image);
  }

  return (
    <>
      <section className="intro">
        <h1 className="intro__title">
          LGTM 画像を、
          <br />
          PR にそのまま。
        </h1>
        <div className="intro__body">
          <p>
            画像を押すと、GitHub に貼れる Markdown がコピーされます。
            <br />
            迷ったら「おまかせ」で1枚どうぞ。
          </p>
          <div className="intro__actions">
            <button type="button" className="btn btn--ink" onClick={copyRandom}>
              おまかせでコピー
            </button>
            <Link href="/create" className="btn btn--line">
              写真から作る
            </Link>
          </div>
        </div>
      </section>

      <div className="toolbar">
        <div className="tabs" role="tablist" aria-label="並び順">
          <Link href="/" className="tab" aria-current={sort === "new" ? "page" : undefined}>
            新着
          </Link>
          <Link href="/?sort=popular" className="tab" aria-current={sort === "popular" ? "page" : undefined}>
            よく使われている
          </Link>
          <button
            type="button"
            className="tab tab--shuffle"
            onClick={shuffle}
            aria-current={sort === "random" ? "page" : undefined}
            title={sort === "random" ? "もう一度シャッフルします" : "画像の並びをシャッフルします"}
          >
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path
                d="M1.5 4h2.6c1.3 0 2.1.5 2.9 1.6l2 2.8c.8 1.1 1.6 1.6 2.9 1.6h2.6M1.5 12h2.6c1.3 0 2.1-.5 2.9-1.6M9 5.6c.8-1.1 1.6-1.6 2.9-1.6h2.6M12.6 2l1.9 2-1.9 2M12.6 10l1.9 2-1.9 2"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {sort === "random" ? "もう一度シャッフル" : "シャッフル"}
          </button>
        </div>
        <p className="toolbar__hint">
          コピーされるもの <code>[![LGTM](…)](…)</code>
        </p>
      </div>

      {list.length === 0 ? (
        <div className="empty">
          <p>まだ1枚もありません。</p>
          <Link href="/create" className="btn btn--ink">
            最初の1枚を作る
          </Link>
        </div>
      ) : (
        <div className="grid">
          {list.map((img, i) => (
            <ImageCard key={img.id} image={img} priority={i < 6} />
          ))}
        </div>
      )}

      {more && (
        <div className="more">
          <button type="button" className="btn btn--line" onClick={loadMore} disabled={loading}>
            {loading ? "読み込み中…" : "もっと見る"}
          </button>
        </div>
      )}
    </>
  );
}
