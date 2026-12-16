import { Link, useLinkStatus } from "@void/react";
import { localePath, useLang } from "../components/i18n";
import "./not-found.css";

// 無い URL と、消えた・非公開になった画像（/p/…）のときに、ヘッダーとフッターの中で出す。
// PR に貼られた古いリンクから来る人が多いので、ギャラリーへ戻る道を先に置く。英語のページ（/en/…）では英語で出す
export default function NotFound() {
  const lang = useLang();
  const en = lang === "en";
  // 画像の詳細（/p/…）のときだけ、消えた・非公開の画像の文にする（第2期 N20）
  const onImage = useLinkStatus((en ? "/en/p" : "/p") as "/", { activeMatch: "prefix" }).active;
  return (
    <section className="lost">
      <p className="lost__code" aria-hidden="true">
        404
      </p>
      <h1 className="lost__title">{en ? "Page not found" : "ページが見つかりません"}</h1>
      <p className="lost__lede">
        {onImage
          ? en
            ? "The image was removed or made private, or the URL is wrong."
            : "画像が削除・非公開になったか、URL が違っています。"
          : en
            ? "The URL may be wrong."
            : "URL が違っているかもしれません。"}
      </p>
      <div className="lost__actions">
        <Link href={localePath(lang, "/")} className="btn btn--ink">
          {en ? "Browse the gallery" : "ギャラリーを見る"}
        </Link>
        <Link href={localePath(lang, "/create")} className="btn btn--line">
          {en ? "Make one from a photo" : "ネットの写真から作る"}
        </Link>
      </div>
    </section>
  );
}
