import { useState } from "react";
import { toast } from "./clipboard";
import { type FavoriteImage, favoriteIndex, favoriteRowShown, restoreFavorite, toggleFavorite, useIsFavorite } from "./favorites";
import { FAVORITES_LIMIT } from "../src/favorites";
import { isGalleryPath } from "../src/gallery-sort";
import { tr, useLang } from "./i18n";
import "./favorite-button.css";

const FULL = () =>
  tr(`お気に入りは ${FAVORITES_LIMIT} 枚までです。どれかを外してから入れてください`, `You can keep up to ${FAVORITES_LIMIT} favorites. Remove one first`);

// お気に入りの ☆。押すたびに入れる・外すを切り替える。
// variant: card（ギャラリーのカードの下の行）/ detail（詳細ページ。文字つき）/ row（トップの列の画像の上。外すだけ）
// beforeRemove: 外す直前に呼ぶ（トップの列で、消えるボタンからフォーカスを移すため）
export function FavoriteButton({
  image,
  variant,
  beforeRemove,
  label,
  initialOn = false,
}: {
  image: FavoriteImage;
  variant: "card" | "detail" | "row";
  beforeRemove?: () => void;
  // 読み上げの名前。同じ文字の画像が多いので、カードでは撮った人も入れる（第2期 N13）
  label?: string;
  // サーバーが Cookie で知っているお気に入りの状態。開いた直後に ☆ が空から塗りに変わらないよう、最初の描画に使う（第2期 H17）
  initialOn?: boolean;
}) {
  // トップの列に並ぶものは、サーバーで描いた時点でお気に入りと分かっている
  const on = useIsFavorite(image.id, variant === "row" || initialOn);
  // 押したときだけ ☆ を弾ませる（開いたときに塗られた ☆ まで動かさない）
  const [pop, setPop] = useState(0);
  const en = useLang() === "en";
  function press() {
    const index = favoriteIndex(image.id);
    if (index >= 0) beforeRemove?.();
    const result = toggleFavorite(image);
    if (result === "full") {
      toast(FULL(), "error");
    } else if (result === "added") {
      setPop((n) => n + 1);
      // トップで列がまだ無いときは、下の画像が動かないよう、トップを開き直したときに出す
      const later = isGalleryPath(location.pathname) && !favoriteRowShown();
      toast(
        later
          ? tr("お気に入りに入れました。ページを開き直すと、上に並びます", "Added to favorites. Reload the page to see them at the top")
          : tr("お気に入りに入れました。トップに並びます", "Added to favorites. They appear at the top of the gallery"),
      );
    } else {
      toast(tr("お気に入りから外しました", "Removed from favorites"), "ok", {
        action: { label: tr("元に戻す", "Undo"), undo: true, run: () => restoreFavorite(image, index) || toast(FULL(), "error") },
      });
    }
  }
  return (
    <button
      type="button"
      className={`fav fav--${variant}`}
      onClick={press}
      // 状態は aria-pressed が伝えるので、読み上げの名前は変えない。同じ文字の画像が多いので、カードと列では文字も入れる
      aria-pressed={on}
      // 詳細では見えている文字がそのまま名前になる（音声で操作する人が、見えている言葉で押せるように）
      aria-label={variant === "detail" ? undefined : (label ?? (en ? `Favorite ${image.caption}` : `${image.caption} をお気に入り`))}
      title={on ? (en ? "Remove from favorites" : "お気に入りから外す") : en ? "Add to favorites" : "お気に入りに入れる"}
      data-on={on || undefined}
    >
      <svg key={pop} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" data-pop={pop > 0 || undefined}>
        <path d="M8 1.9l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.3l-3.6 1.9.7-4.1-3-2.9 4.1-.6z" strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
      {variant === "detail" && (
        // 2 つの文字を重ねて置き、長い方の幅をいつも取っておく（開いた後に塗り直しても、横のボタンが動かない）
        <span className="fav__label">
          <span data-show={!on || undefined}>{en ? "Favorite" : "お気に入り"}</span>
          <span data-show={on || undefined}>{en ? "Favorited" : "お気に入り済み"}</span>
        </span>
      )}
    </button>
  );
}
