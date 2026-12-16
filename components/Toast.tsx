import { useEffect, useRef, useState } from "react";
import { useLang } from "./i18n";
import "./toast-note.css";

// thumb: コピーした画像の小さな見本（どれが入ったか分かるように）。action: 「元に戻す」などの 1 つの操作
// action.undo: 消したものを戻す操作。キーボードで消したときだけ、このボタンへフォーカスを移す
// （「別の1枚」のような操作に移すと、次の Enter で黙ってクリップボードが替わるので移さない）
// spoken: 読み上げだけ、見た目より詳しい文にする（おまかせで何が入ったかを伝える。第2期 A11）
// note: 2 行目に添える短い案内（初めてコピーした人に、貼る場所を伝える）
export type ToastExtra = { thumb?: string; spoken?: string; note?: string; action?: { label: string; run: () => void; undo?: boolean } };
// keyboard: キーボードで押したときの知らせ。操作があれば、そのボタンへフォーカスを移す（最後尾の知らせまで Tab で 90 回かかるため）
type Item = { id: number; message: string; tone: "ok" | "error"; top: boolean; keyboard: boolean } & ToastExtra;

// 知らせの高さ＋下の余白。押した場所がこれより下なら、知らせが指先の項目にかぶるので上に出す（D2）
const BOTTOM_ZONE = 96;

export function Toaster() {
  const lang = useLang();
  const [item, setItem] = useState<Item | null>(null);
  // 読み上げる文。同じ文が続いても読まれるよう、いったん空にしてから次のフレームで入れる
  const [spoken, setSpoken] = useState<{ text: string; tone: "ok" | "error" }>({ text: "", tone: "ok" });
  const actionRef = useRef<HTMLButtonElement>(null);
  const speakTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // 操作を押した後にフォーカスを返す先（トーストを出した時点でフォーカスがあった所）
  const returnTo = useRef<HTMLElement | null>(null);
  // 最後にクリックした位置と時刻（Safari はボタンを押してもフォーカスを移さないので、押した位置で判断する）
  const lastClick = useRef<{ y: number; at: number } | null>(null);
  // 最後に Enter・Space を押した時刻（キーボードで押したかを、クリックが無いことからではなくキーで判断する）
  const lastKey = useRef(0);
  // 元の場所へフォーカスを返す予約（次の知らせが来たら取り消す）
  const giveBackFrame = useRef(0);

  // 消すときは読み上げの文も消す（読み上げのカーソルで古い文に行き当たらないように）
  function dismiss() {
    setItem(null);
    clearTimeout(speakTimer.current);
    setSpoken((s) => ({ ...s, text: "" }));
  }

  function startTimer(it: Item) {
    clearTimeout(timer.current);
    // 失敗の文と、操作の付いた知らせは、読んで次の手を考える時間が要るので長く残す
    // 案内を添えたものも、読み終えるまで残す
    timer.current = setTimeout(dismiss, it.tone === "error" || it.action || it.note ? 6000 : 2600);
  }

  useEffect(() => {
    const onToast = (e: Event) => {
      const { message, tone, thumb, action, note, spoken: spokenText } = (e as CustomEvent).detail;
      const active = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
      returnTo.current = active;
      const rect = active?.getBoundingClientRect();
      // 2 秒より前のクリックは、この知らせのきっかけではないとみなす（送信を待つあいだのスクロールなど）
      const click = lastClick.current && Date.now() - lastClick.current.at < 2000 ? lastClick.current : null;
      const y = click ? click.y : rect ? rect.bottom : null;
      // 押した場所が下のほうなら上に出す（D2）。押してから時間がたって届いた知らせ（作るのに失敗した、など）は、
      // 押した場所が分からないので、知らせの出る所（画面の下の中央）に押せるもの（「もっと見る」など）があれば上に出す（第2期 N23）
      const under = click
        ? null
        : document.elementFromPoint(window.innerWidth / 2, window.innerHeight - BOTTOM_ZONE / 2)
            ?.closest("button, a, input, select, textarea, [role='button']");
      // ギャラリーのカードや列の画像は画面いっぱいに並ぶので数えない（それで上に出すと、キーボードでのコピーがいつも上になる）
      const covers = !!under && !under.closest(".toast-region, .card, .recent__cell");
      const top = (y !== null && y > window.innerHeight - BOTTOM_ZONE) || covers;
      cancelAnimationFrame(giveBackFrame.current);
      const keyboard = !click && Date.now() - lastKey.current < 2000;
      const it: Item = { id: Date.now(), message, tone, thumb, action, note, top, keyboard };
      setItem(it);
      startTimer(it);
      // 同じ文が続いても読まれるよう、いったん空にしてから入れる（同じフレームにまとめられないよう少し待つ）
      clearTimeout(speakTimer.current);
      setSpoken({ text: "", tone });
      speakTimer.current = setTimeout(() => setSpoken({ text: spokenText ?? message, tone }), 60);
    };
    // キーボードで押したとき（detail が 0）は、フォーカスのある項目の位置で判断する
    const onClick = (e: MouseEvent) => {
      lastClick.current = e.detail === 0 ? null : { y: e.clientY, at: Date.now() };
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") lastKey.current = Date.now();
    };
    window.addEventListener("lgtm:toast", onToast);
    window.addEventListener("click", onClick, true);
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("lgtm:toast", onToast);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("keydown", onKey, true);
      clearTimeout(speakTimer.current);
      clearTimeout(timer.current);
    };
  }, []);

  // カーソルを載せている・フォーカスしているあいだは消さない（「元に戻す」を押す前に消えないように）
  const hold = () => clearTimeout(timer.current);
  const release = () => item && startTimer(item);

  // 元の場所へフォーカスを返す。元の要素が描き直されていたら、同じ id の新しい要素か本文へ
  function giveBack() {
    const prev = returnTo.current;
    giveBackFrame.current = requestAnimationFrame(() => {
      const next = (prev?.isConnected ? prev : prev?.id ? document.getElementById(prev.id) : null) ?? document.getElementById("main");
      next?.focus({ preventScroll: true });
    });
  }

  // キーボードで消したときは「元に戻す」へフォーカスを移す。Esc か Tab で元の場所へ戻る
  useEffect(() => {
    if (item?.keyboard && item.action?.undo) actionRef.current?.focus({ preventScroll: true });
  }, [item]);

  return (
    <div className="toast-region" data-top={item?.top || undefined}>
      {/* 読み上げは文だけ。ボタンの名前まで続けて読まれないよう、知らせる領域を分けている。
          失敗はすぐ読まれるよう alert（assertive）に、ほかは status（polite）に入れる */}
      <p className="sr-only" role="status" aria-live="polite">
        {spoken.tone === "ok" ? spoken.text : ""}
      </p>
      <p className="sr-only" role="alert">
        {spoken.tone === "error" ? spoken.text : ""}
      </p>
      {item && (
        <div
          key={item.id}
          className={`toast toast--${item.tone}`}
          data-note={item.note ? "" : undefined}
          onMouseEnter={hold}
          onMouseLeave={release}
          onFocus={hold}
          onBlur={release}
        >
          {item.thumb ? (
            <img className="toast__thumb" src={item.thumb} alt="" width={40} height={25} />
          ) : (
            <span className="toast__mark" aria-hidden="true">
              {item.tone === "ok" ? <Check /> : "!"}
            </span>
          )}
          <span aria-hidden="true" id={`toast-${item.id}`} className={item.note ? "toast__text" : undefined}>
            {item.message}
            {item.note && <span className="toast__note">{item.note}</span>}
          </span>
          {item.action && (
            <button
              ref={actionRef}
              type="button"
              className="toast__action"
              aria-describedby={`toast-${item.id}`}
              onKeyDown={(e) => {
                // 知らせは画面の最後にあるので、Tab で先へ進むとブラウザの外に出てしまう。元の場所へ戻す
                if (e.key === "Escape" || e.key === "Tab") {
                  e.preventDefault();
                  dismiss();
                  giveBack();
                }
              }}
              onClick={() => {
                // 先に消す（操作が失敗の知らせを出したとき、それまで消さないように）
                dismiss();
                item.action?.run();
                // 押したボタンは消えるので、元の場所へフォーカスを返す
                giveBack();
              }}
            >
              {item.action.label}
            </button>
          )}
          {item.tone === "error" && (
            <button type="button" className="toast__close" onClick={dismiss} aria-label={lang === "en" ? "Close" : "閉じる"}>
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function Check({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8.5l3.2 3L13 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
