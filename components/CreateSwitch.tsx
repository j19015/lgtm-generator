import { Link } from "@void/react";

// 「作る」の中の切り替え。ネットの写真（Wikimedia Commons）から作るか、手元の写真を投稿するか。
// 「Commons」は知らない人が多いので、画面では一般の言葉で呼ぶ（Koki さんの提案）
export function CreateSwitch({ current }: { current: "commons" | "upload" }) {
  return (
    <nav className="switch" aria-label="作り方">
      <Link href="/create" className="switch__item" aria-current={current === "commons" ? "page" : undefined}>
        <span className="switch__label">ネットの写真</span>
        <span className="switch__hint">使ってよい写真を探す・ログイン不要</span>
        {/* C7: 狭い画面では短く */}
        <span className="switch__hint switch__hint--short">ログイン不要</span>
      </Link>
      <Link href="/upload" className="switch__item" aria-current={current === "upload" ? "page" : undefined}>
        <span className="switch__label">手元の写真</span>
        <span className="switch__hint">GitHub でログイン・確認後に公開</span>
        <span className="switch__hint switch__hint--short">要ログイン</span>
      </Link>
    </nav>
  );
}
