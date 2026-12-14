import { Link } from "@void/react";
import { useEffect, useRef, useState } from "react";
import { copyMarkdown, toast } from "../components/clipboard";
import { ImageCard } from "../components/ImageCard";
import type { PublicImage } from "../src/present";
import type { Props } from "./index.server";

export default function Gallery({ sort, images, hasMore }: Props) {
  const [list, setList] = useState<PublicImage[]>(images);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(hasMore);
  const [loading, setLoading] = useState(false);

  // 並び順を切り替えたとき（ページの props が変わったとき）に一覧を差し替える
  const [shownSort, setShownSort] = useState(sort);
  if (shownSort !== sort) {
    setShownSort(sort);
    setList(images);
    setPage(1);
    setMore(hasMore);
  }

  // 「おまかせでコピー」で使う1枚を先に選んでおく
  const nextRandom = useRef<PublicImage | null>(null);
  async function fetchRandom(): Promise<PublicImage | null> {
    try {
      const res = await fetch("/api/images/random");
      if (!res.ok) return null;
      return ((await res.json()) as { image: PublicImage }).image;
    } catch {
      return null;
    }
  }
  function pickRandom() {
    fetchRandom().then((image) => {
      nextRandom.current = image;
    });
  }
  useEffect(pickRandom, []);

  async function loadMore() {
    setLoading(true);
    try {
      const res = await fetch(`/api/images?sort=${sort}&page=${page + 1}`);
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

  async function copyRandom() {
    // Safari は、押してから通信を待つとコピーを許さない。先に1枚選んでおき、押した瞬間にコピーする
    const picked = nextRandom.current;
    nextRandom.current = null;
    const done = picked ? copyMarkdown(picked) : null;
    pickRandom();
    if (done) return done;
    const image = await fetchRandom();
    if (!image) return toast("まだ画像がありません", "error");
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
