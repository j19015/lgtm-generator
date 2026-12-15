import { Link, useRouter } from "@void/react";
import "./not-found.css";

// 読み込みや表示に失敗したとき。中身は本番では出さない（Void が汎用の文にする）ので、やり直す道だけを置く
export default function ErrorPage() {
  const router = useRouter();
  return (
    <section className="lost">
      <h1 className="lost__title">ページを表示できませんでした</h1>
      <p className="lost__lede">時間をおいて、もう一度お試しください。</p>
      <div className="lost__actions">
        <button type="button" className="btn btn--ink" onClick={() => router.refresh()}>
          もう一度読み込む
        </button>
        <Link href="/" className="btn btn--line">
          ギャラリーへ戻る
        </Link>
      </div>
    </section>
  );
}
