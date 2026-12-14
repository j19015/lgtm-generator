import { useEffect, useState } from "react";

type Item = { id: number; message: string; tone: "ok" | "error" };

export function Toaster() {
  const [item, setItem] = useState<Item | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onToast = (e: Event) => {
      const { message, tone } = (e as CustomEvent).detail;
      setItem({ id: Date.now(), message, tone });
      clearTimeout(timer);
      // 失敗の文は長めで、読んで次の手を考える時間が要るので長く残す
      timer = setTimeout(() => setItem(null), tone === "error" ? 6000 : 2600);
    };
    window.addEventListener("lgtm:toast", onToast);
    return () => window.removeEventListener("lgtm:toast", onToast);
  }, []);
  return (
    // 読み上げは 1 か所の領域だけで行う（入れ子にすると 2 回読まれることがある）
    <div className="toast-region" role="status" aria-live="polite">
      {item && (
        <div key={item.id} className={`toast toast--${item.tone}`}>
          <span className="toast__mark" aria-hidden="true">
            {item.tone === "ok" ? <Check /> : "!"}
          </span>
          {item.message}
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
