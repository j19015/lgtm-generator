import { Link } from "@void/react";
import "./not-found.css";

// 無い URL と、消えた・非公開になった画像（/p/…）のときに、ヘッダーとフッターの中で出す。
// PR に貼られた古いリンクから来る人が多いので、ギャラリーへ戻る道を先に置く
export default function NotFound() {
  return (
    <section className="lost">
      <p className="lost__code" aria-hidden="true">
        404
      </p>
      <h1 className="lost__title">ページが見つかりません</h1>
      <p className="lost__lede">画像が削除・非公開になったか、URL が違っています。</p>
      <div className="lost__actions">
        <Link href="/" className="btn btn--ink">
          ギャラリーを見る
        </Link>
        <Link href="/create" className="btn btn--line">
          ネットの写真から作る
        </Link>
      </div>
    </section>
  );
}
