import { useState } from "react";
import { toast } from "./clipboard";
import { type FavoriteImage, favoriteIndex, favoriteRowShown, restoreFavorite, toggleFavorite, useIsFavorite } from "./favorites";
import { FAVORITES_LIMIT } from "../src/favorites";
import "./favorite-button.css";

const FULL = `お気に入りは ${FAVORITES_LIMIT} 枚までです。どれかを外してから入れてください`;

// お気に入りの ☆。押すたびに入れる・外すを切り替える。
// variant: card（ギャラリーのカードの下の行）/ detail（詳細ページ。文字つき）/ row（トップの列の画像の上。外すだけ）
// beforeRemove: 外す直前に呼ぶ（トップの列で、消えるボタンからフォーカスを移すため）
export function FavoriteButton({
  image,
  variant,
  beforeRemove,
}: {
  image: FavoriteImage;
  variant: "card" | "detail" | "row";
  beforeRemove?: () => void;
}) {
  // トップの列に並ぶものは、サーバーで描いた時点でお気に入りと分かっている
  const on = useIsFavorite(image.id, variant === "row");
  // 押したときだけ ☆ を弾ませる（開いたときに塗られた ☆ まで動かさない）
  const [pop, setPop] = useState(0);
  function press() {
    const index = favoriteIndex(image.id);
    if (index >= 0) beforeRemove?.();
    const result = toggleFavorite(image);
    if (result === "full") {
      toast(FULL, "error");
    } else if (result === "added") {
      setPop((n) => n + 1);
      // トップで列がまだ無いときは、下の画像が動かないよう、トップを開き直したときに出す
      const later = location.pathname === "/" && !favoriteRowShown();
      toast(later ? "お気に入りに入れました。ページを開き直すと、上に並びます" : "お気に入りに入れました。トップに並びます");
    } else {
      toast("お気に入りから外しました", "ok", {
        action: { label: "元に戻す", undo: true, run: () => restoreFavorite(image, index) || toast(FULL, "error") },
      });
    }
  }
  return (
    <button
      type="button"
      className={`fav fav--${variant}`}
      onClick={press}
      // 状態は aria-pressed が伝えるので、名前は変えない。同じ文字の画像が多いので、カードと列では文字も入れる
      aria-pressed={on}
      aria-label={variant === "detail" ? undefined : `${image.caption} をお気に入り`}
      title={on ? "お気に入りから外す" : "お気に入りに入れる"}
      data-on={on || undefined}
    >
      <svg key={pop} viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" data-pop={pop > 0 || undefined}>
        <path d="M8 1.9l1.8 3.7 4.1.6-3 2.9.7 4.1L8 11.3l-3.6 1.9.7-4.1-3-2.9 4.1-.6z" strokeWidth="1.3" strokeLinejoin="round" />
      </svg>
      {variant === "detail" && <span>お気に入り</span>}
    </button>
  );
}
