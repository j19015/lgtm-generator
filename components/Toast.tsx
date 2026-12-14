import { useEffect, useRef, useState } from "react";

// thumb: コピーした画像の小さな見本（どれが入ったか分かるように）。action: 「元に戻す」などの 1 つの操作
export type ToastExtra = { thumb?: string; action?: { label: string; run: () => void } };
// keyboard: キーボードで押したときの知らせ。操作があれば、そのボタンへフォーカスを移す（最後尾の知らせまで Tab で 90 回かかるため）
type Item = { id: number; message: string; tone: "ok" | "error"; top: boolean; keyboard: boolean } & ToastExtra;

// 知らせの高さ＋下の余白。押した場所がこれより下なら、知らせが指先の項目にかぶるので上に出す（D2）
const BOTTOM_ZONE = 96;

export function Toaster() {
  const [item, setItem] = useState<Item | null>(null);
  // 読み上げる文。同じ文が続いても読まれるよう、いったん空にしてから次のフレームで入れる
  const [spoken, setSpoken] = useState<{ text: string; tone: "ok" | "error" }>({ text: "", tone: "ok" });
  const actionRef = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // 操作を押した後にフォーカスを返す先（トーストを出した時点でフォーカスがあった所）
  const returnTo = useRef<HTMLElement | null>(null);
  // 最後にクリックした位置と時刻（Safari はボタンを押してもフォーカスを移さないので、押した位置で判断する）
  const lastClick = useRef<{ y: number; at: number } | null>(null);

  function startTimer(it: Item) {
    clearTimeout(timer.current);
    // 失敗の文と、操作の付いた知らせは、読んで次の手を考える時間が要るので長く残す
    timer.current = setTimeout(() => setItem(null), it.tone === "error" || it.action ? 6000 : 2600);
  }

  useEffect(() => {
    const onToast = (e: Event) => {
      const { message, tone, thumb, action } = (e as CustomEvent).detail;
      const active = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
      returnTo.current = active;
      const rect = active?.getBoundingClientRect();
      // 2 秒より前のクリックは、この知らせのきっかけではないとみなす（送信を待つあいだのスクロールなど）
      const click = lastClick.current && Date.now() - lastClick.current.at < 2000 ? lastClick.current : null;
      const y = click ? click.y : rect ? rect.bottom : null;
      const top = y !== null && y > window.innerHeight - BOTTOM_ZONE;
      const it: Item = { id: Date.now(), message, tone, thumb, action, top, keyboard: !click };
      setItem(it);
      startTimer(it);
      setSpoken({ text: "", tone });
      requestAnimationFrame(() => setSpoken({ text: message, tone }));
    };
    // キーボードで押したとき（detail が 0）は、フォーカスのある項目の位置で判断する
    const onClick = (e: MouseEvent) => {
      lastClick.current = e.detail === 0 ? null : { y: e.clientY, at: Date.now() };
    };
    window.addEventListener("lgtm:toast", onToast);
    window.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("lgtm:toast", onToast);
      window.removeEventListener("click", onClick, true);
      clearTimeout(timer.current);
    };
  }, []);

  // カーソルを載せている・フォーカスしているあいだは消さない（「元に戻す」を押す前に消えないように）
  const hold = () => clearTimeout(timer.current);
  const release = () => item && startTimer(item);

  // 元の場所へフォーカスを返す。元の要素が描き直されていたら、同じ id の新しい要素か本文へ
  function giveBack() {
    const prev = returnTo.current;
    requestAnimationFrame(() => {
      const next = (prev?.isConnected ? prev : prev?.id ? document.getElementById(prev.id) : null) ?? document.getElementById("main");
      next?.focus({ preventScroll: true });
    });
  }

  // キーボードで押したときは、操作のボタンへフォーカスを移す。Esc か Tab で元の場所へ戻る
  useEffect(() => {
    if (item?.keyboard && item.action) actionRef.current?.focus({ preventScroll: true });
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
          <span aria-hidden="true" id={`toast-${item.id}`}>
            {item.message}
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
                  setItem(null);
                  giveBack();
                }
              }}
              onClick={() => {
                item.action?.run();
                setItem(null);
                // 押したボタンは消えるので、元の場所へフォーカスを返す
                giveBack();
              }}
            >
              {item.action.label}
            </button>
          )}
          {item.tone === "error" && (
            <button type="button" className="toast__close" onClick={() => setItem(null)} aria-label="閉じる">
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
