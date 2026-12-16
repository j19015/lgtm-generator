import { type ReactNode, useEffect, useRef, useState } from "react";
import { signInWithGitHub } from "./auth";
import { toast } from "./clipboard";
import { localePath, useLang } from "./i18n";

// GitHub でログインするボタン。押したら「移動しています…」にして二度押しを止め、失敗したら知らせる（第2期 U10）。
// いままでは押しても何も変わらず、失敗しても何も出なかった
export function SignInButton({
  className,
  next,
  title,
  busyLabel,
  children,
}: {
  className: string;
  next?: string;
  title?: string;
  busyLabel?: string;
  children: ReactNode;
}) {
  const lang = useLang();
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // GitHub から「戻る」で帰ってきたとき（ページがそのまま戻る bfcache）、「移動しています…」のまま残さない
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) setBusy(false);
    };
    window.addEventListener("pageshow", onShow);
    return () => {
      window.removeEventListener("pageshow", onShow);
      clearTimeout(timer.current);
    };
  }, []);
  async function press() {
    if (busy) return;
    setBusy(true);
    try {
      const res = (await signInWithGitHub(next && localePath(lang, next))) as { error?: unknown } | undefined;
      if (res?.error) throw new Error();
      // 成功すると GitHub へ移るので、ここでは戻さない（戻る操作で帰ってきたときのために、少し後で戻す）
      timer.current = setTimeout(() => setBusy(false), 8000);
    } catch {
      setBusy(false);
      toast(
        lang === "en" ? "Couldn’t start signing in. Wait a moment and try again" : "ログインを始められませんでした。少し待ってからもう一度お試しください",
        "error",
      );
    }
  }
  return (
    <button type="button" className={className} onClick={press} aria-disabled={busy || undefined} title={title}>
      {busy ? (busyLabel ?? (lang === "en" ? "Redirecting to GitHub…" : "GitHub に移動しています…")) : children}
    </button>
  );
}
