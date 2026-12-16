// ヘッダーの言語の切り替え。地球儀のアイコンと、いまの言語の名前と ▾ のボタンで、押すと言語の一覧が開く。
// Docusaurus（翻訳のアイコン＋いまの言語名＋▾）、VitePress（ナビの言語のフライアウト）、Starlight（翻訳のアイコン付きの選択）にならった。
// ナビの項目と見分けが付くよう、画面の色と同じ丸い枠に入れる。
// 言語の名前はその言語で書き、国旗は使わない。一覧の項目はふつうのリンクで、<html lang> を変えるためページごと読み直す
import { useEffect, useId, useRef, useState } from "react";
import type { Lang, switchTarget } from "../src/locale";
import "./lang-menu.css";

const NAMES: Record<Lang, string> = { ja: "日本語", en: "English" };
const SHORT: Record<Lang, string> = { ja: "JA", en: "EN" };

export function LangMenu({ lang, target }: { lang: Lang; target: ReturnType<typeof switchTarget> }) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  // 一覧の中を押しているあいだ。Safari はリンクを押してもフォーカスを移さないので、blur で閉じると押す前に一覧が消える
  const pressing = useRef(false);

  // 外を押す・Esc で閉じる。Esc のときはボタンへフォーカスを戻す
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      // フォーカスがこの中にあるときだけボタンへ戻す（ほかの所で Esc を押したときに奪わない）
      if (boxRef.current?.contains(document.activeElement)) buttonRef.current?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // 同じページへ行くときだけ ?クエリ と #節 を引き継ぐ（押す直前に足す。中クリックでも効くよう、フォーカスとポインターでも）
  const carry = (e: { currentTarget: HTMLAnchorElement }) => {
    if (target.same) e.currentTarget.href = target.href + location.search + location.hash;
  };

  const label = lang === "en" ? "Language" : "言語";
  return (
    <div
      className="lang-menu"
      ref={boxRef}
      // フォーカスが一覧の外へ出たら閉じる（Tab で先へ進んだとき）
      onPointerDown={() => {
        pressing.current = true;
        document.addEventListener("pointerup", () => (pressing.current = false), { once: true });
      }}
      onBlur={(e) => {
        if (pressing.current) return;
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className="lang-menu__button"
        aria-expanded={open}
        aria-controls={listId}
        // 見えている文字（言語名・略称）を名前に含める（WCAG 2.5.3）
        aria-label={`${label}: ${NAMES[lang]} (${SHORT[lang]})`}
        onClick={() => setOpen((v) => !v)}
      >
        <GlobeIcon />
        <span className="lang-menu__name">{NAMES[lang]}</span>
        <span className="lang-menu__short" aria-hidden="true">
          {SHORT[lang]}
        </span>
        <svg className="lang-menu__chevron" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
          <path d="M2 3.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <ul id={listId} className="lang-menu__list" hidden={!open}>
        {(["ja", "en"] as const).map((l) =>
          l === lang ? (
            <li key={l}>
              <span className="lang-menu__item" aria-current="true" lang={l}>
                {NAMES[l]}
                <CheckIcon />
              </span>
            </li>
          ) : (
            <li key={l}>
              <a className="lang-menu__item" href={target.href} hrefLang={l} lang={l} onFocus={carry} onPointerDown={carry} onClick={carry}>
                {NAMES[l]}
              </a>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}

// 地球儀（Lucide の globe、ISC ライセンス）
function GlobeIcon() {
  return (
    <svg className="lang-menu__globe" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
      <path d="M2 12h20" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
