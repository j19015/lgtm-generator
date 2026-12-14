import { Link } from "@void/react";

// 「つくる」の中の切り替え。Commons の写真から作るか、自分の画像を投稿するか
export function CreateSwitch({ current }: { current: "commons" | "upload" }) {
  return (
    <nav className="switch" aria-label="作り方">
      <Link href="/create" className="switch__item" aria-current={current === "commons" ? "page" : undefined}>
        <span className="switch__label">Commons の写真</span>
        <span className="switch__hint">すぐ使える・ログイン不要</span>
      </Link>
      <Link href="/upload" className="switch__item" aria-current={current === "upload" ? "page" : undefined}>
        <span className="switch__label">自分の画像</span>
        <span className="switch__hint">GitHub でログイン・確認後に公開</span>
      </Link>
    </nav>
  );
}
