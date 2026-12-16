import { Link } from "@void/react";
import { localePath, useLang, useT } from "./i18n";

// 「作る」の中の切り替え。ネットの写真（Wikimedia Commons）から作るか、手元の写真を投稿するか。
// 「Commons」は知らない人が多いので、画面では一般の言葉で呼ぶ（Koki さんの提案）
export function CreateSwitch({ current }: { current: "commons" | "upload" }) {
  const lang = useLang();
  const t = useT();
  return (
    <nav className="switch" aria-label={t("作り方", "How to make")}>
      <Link href={localePath(lang, "/create")} className="switch__item" aria-current={current === "commons" ? "page" : undefined}>
        <span className="switch__label">{t("ネットの写真", "Photos online")}</span>
        <span className="switch__hint">{t("使ってよい写真を探す・ログイン不要", "Free-to-use photos. No sign-in needed")}</span>
        {/* C7: 狭い画面では短く */}
        <span className="switch__hint switch__hint--short">{t("ログイン不要", "No sign-in")}</span>
      </Link>
      <Link href={localePath(lang, "/upload")} className="switch__item" aria-current={current === "upload" ? "page" : undefined}>
        <span className="switch__label">{t("手元の写真", "Your photos")}</span>
        <span className="switch__hint">{t("GitHub でログイン・確認後に公開", "Sign in with GitHub. Public after review")}</span>
        <span className="switch__hint switch__hint--short">{t("要ログイン", "Sign-in required")}</span>
      </Link>
    </nav>
  );
}
