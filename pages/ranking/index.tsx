import { Link } from "@void/react";
import { ImageCard } from "../../components/ImageCard";
import { localePath, useLang } from "../../components/i18n";
import { rankingShareText, rankingUrl, xIntentUrl } from "../../src/ranking-share";
import { weekLabel } from "../../src/week";
import type { Props } from "./index.server";
import "./ranking.css";

// 週間ランキング（/ranking、/ranking/2026-12-14、英語は /en/ranking）。
// その週にコピーされた回数（同じ人の同じ画像は 1 日 1 回まで）の多い順に 10 枚。画像を押すとギャラリーと同じく Markdown をコピーする
export default function Ranking({ week, current, prevWeek, nextWeek, thisWeek, base, items, favorites }: Props) {
  const lang = useLang();
  const en = lang === "en";
  const range = weekLabel(week, lang);
  const weekHref = (w: string) => localePath(lang, `/ranking/${w}` as "/ranking");
  const share = xIntentUrl(rankingShareText(week, current, items, lang), rankingUrl(base, week, lang));
  const favoriteSet = new Set(favorites);
  return (
    <section className="ranking">
      <header className="ranking__head">
        <h1 className="page-title">{en ? "Weekly ranking" : "週間ランキング"}</h1>
        <p className="lede">
          {en
            ? `The images copied most often ${current ? "this week so far" : "that week"}. Each person counts once per image per day. Click an image to copy its Markdown.`
            : `${current ? "今週これまでに" : "この週に"}よくコピーされた画像です。同じ人の同じ画像は 1 日 1 回だけ数えます。押すと Markdown をコピーします。`}
        </p>
      </header>

      <nav className="ranking__weeks" aria-label={en ? "Weeks" : "週の切り替え"}>
        {prevWeek ? (
          <Link href={weekHref(prevWeek)} rel="prev">
            {en ? "← Previous week" : "← 前の週"}
          </Link>
        ) : (
          <span aria-hidden="true" />
        )}
        <p className="ranking__range">
          <span>{range}</span>
          {current && <span className="ranking__live">{en ? "Counting" : "集計中"}</span>}
        </p>
        {nextWeek ? (
          <Link href={weekHref(nextWeek)} rel="next">
            {nextWeek === thisWeek ? (en ? "This week →" : "今週 →") : en ? "Next week →" : "次の週 →"}
          </Link>
        ) : (
          <span aria-hidden="true" />
        )}
      </nav>

      {items.length === 0 ? (
        <p className="ranking__empty">
          {current
            ? en
              ? "No copies yet this week. "
              : "今週のコピーはまだありません。"
            : en
              ? "No images were copied that week. "
              : "この週にコピーされた画像はありません。"}
          <Link href={localePath(lang, "/")}>{en ? "Open the gallery" : "ギャラリーを開く"}</Link>
        </p>
      ) : (
        <>
          {/* 見た目の番号を消すと Safari が一覧として読まないので role を付ける。順位は同じ回数で並ぶ（1, 2, 2, 4）ので、番号は各項目の見出しで読む */}
          <ol className="ranking__list" role="list">
            {items.map((img, i) => (
              <li key={img.id} className="ranking__item" data-top={img.rank <= 3 || undefined}>
                <p className="ranking__rank">
                  <span className="ranking__no">{en ? `#${img.rank}` : `${img.rank}位`}</span>
                  <span className="ranking__count">{en ? `${img.weekCopies} ${img.weekCopies === 1 ? "copy" : "copies"}` : `${img.weekCopies} 回`}</span>
                </p>
                <ImageCard image={img} priority={i < 4} favorited={favoriteSet.has(img.id)} />
              </li>
            ))}
          </ol>
          <p className="ranking__share">
            <a className="btn btn--line" href={share} target="_blank" rel="noopener" aria-label={en ? "Share on X (opens in a new tab)" : "X で共有（新しいタブで開きます）"}>
              {en ? "Share on X" : "X で共有"}
            </a>
          </p>
        </>
      )}
    </section>
  );
}
