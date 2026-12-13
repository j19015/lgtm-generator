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
      timer = setTimeout(() => setItem(null), 2600);
    };
    window.addEventListener("lgtm:toast", onToast);
    return () => window.removeEventListener("lgtm:toast", onToast);
  }, []);
  return (
    <div className="toast-region" role="status" aria-live="polite">
      {item && (
        <div key={item.id} className={`toast toast--${item.tone}`}>
          <span className="toast__mark" aria-hidden="true">
            {item.tone === "ok" ? <Check /> : "!"}
          </span>
          {item.message}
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
