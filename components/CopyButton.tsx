import { useEffect, useRef, useState } from "react";
import { copyText, toast } from "./clipboard";
import { useT } from "./i18n";
import "./copy-button.css";

// コードの右上などに置く、アイコンつきのコピーボタン。押すと少しのあいだ ✓ に変わる
// （GitHub・Stripe・Vercel のドキュメントと同じ形）。読み上げは画面下の通知に任せ、ボタンの名前は変えない
// done: コピーできたときの通知の文言
export function CopyButton({
  text,
  label,
  className = "",
  done: doneMessage,
}: {
  text: string;
  label: string;
  className?: string;
  done?: string;
}) {
  const t = useT();
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    if (await copyText(text)) {
      toast(doneMessage ?? t("コピーしました", "Copied"));
      setDone(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setDone(false), 1600);
    } else {
      toast(t("コピーできませんでした", "Couldn’t copy"), "error");
    }
  }

  return (
    <button type="button" className={`copy-btn ${className}`} onClick={copy} aria-label={label} data-done={done || undefined}>
      {/* 2つの表示を同じ枠に重ね、広い方の幅に合わせる（押しても幅が変わらない） */}
      <span className="copy-btn__face" data-show={!done || undefined}>
        <svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true">
          <rect x="5.25" y="5.25" width="8" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
          <path d="M10.75 3.5v-.25a1.5 1.5 0 0 0-1.5-1.5h-5a1.5 1.5 0 0 0-1.5 1.5v5a1.5 1.5 0 0 0 1.5 1.5h.25" stroke="currentColor" strokeWidth="1.4" />
        </svg>
        {t("コピー", "Copy")}
      </span>
      <span className="copy-btn__face" data-show={done || undefined}>
        <svg viewBox="0 0 16 16" width="13" height="13" fill="none" aria-hidden="true">
          <path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {t("コピー済み", "Copied")}
      </span>
    </button>
  );
}
