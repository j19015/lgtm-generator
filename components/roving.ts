// 横に並んだ列（トップのお気に入り・最近コピーした画像）を、Tab では 1 回だけ止まり、中は矢印キーで動く作りにする（第2期 H5）。
// 列ごとに Tab が 12〜130 回止まり、一覧へたどり着くまでが長かったため（roving tabindex）。
// 列の中のボタン（画像と ☆）を順に並べ、最後に触ったものだけ tabIndex=0 にする。マウスで押したときも、そこを覚える。
// 覚えるのは位置ではなく要素（外す・戻す・先頭に足すで並びが変わっても、止まる所がずれないように）
import { type RefObject, useEffect, useRef } from "react";

export function useRovingRow(ref: RefObject<HTMLElement | null>, deps: unknown[], describedBy?: string) {
  const active = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const items = () => [...root.querySelectorAll<HTMLElement>("button")];
    const paint = () => {
      const list = items();
      if (list.length === 0) return;
      const focused = document.activeElement instanceof HTMLElement && root.contains(document.activeElement) ? document.activeElement : null;
      if (focused && list.includes(focused)) active.current = focused;
      else if (!active.current || !active.current.isConnected || !list.includes(active.current)) active.current = list[0];
      for (const el of list) {
        el.tabIndex = el === active.current ? 0 : -1;
        // 列の中の動き方を、止まったボタンで読み上げる
        if (describedBy) el.setAttribute("aria-describedby", describedBy);
      }
    };
    paint();
    const onFocus = () => paint();
    const onKey = (e: KeyboardEvent) => {
      const list = items();
      const i = list.indexOf(document.activeElement as HTMLElement);
      if (i < 0) return;
      const next =
        e.key === "ArrowRight" ? Math.min(list.length - 1, i + 1) : e.key === "ArrowLeft" ? Math.max(0, i - 1) : e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : null;
      if (next === null) return;
      e.preventDefault();
      list[next].focus();
      list[next].scrollIntoView({ block: "nearest", inline: "nearest" });
    };
    root.addEventListener("focusin", onFocus);
    root.addEventListener("keydown", onKey);
    return () => {
      root.removeEventListener("focusin", onFocus);
      root.removeEventListener("keydown", onKey);
    };
    // 列の中身が変わったら（外した・戻した）、止まる所を付け直す
  }, deps);
}
