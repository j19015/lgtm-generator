import { Link, useRouter } from "@void/react";
import { localePath, useLang } from "../components/i18n";
import "./not-found.css";

// 読み込みや表示に失敗したとき。中身は本番では出さない（Void が汎用の文にする）ので、やり直す道だけを置く
export default function ErrorPage() {
  const router = useRouter();
  const lang = useLang();
  const en = lang === "en";
  return (
    <section className="lost">
      <h1 className="lost__title">{en ? "Couldn’t show this page" : "ページを表示できませんでした"}</h1>
      <p className="lost__lede">{en ? "Please try again in a moment." : "時間をおいて、もう一度お試しください。"}</p>
      <div className="lost__actions">
        <button type="button" className="btn btn--ink" onClick={() => router.refresh()}>
          {en ? "Reload" : "もう一度読み込む"}
        </button>
        <Link href={localePath(lang, "/")} className="btn btn--line">
          {en ? "Back to the gallery" : "ギャラリーへ戻る"}
        </Link>
      </div>
    </section>
  );
}
