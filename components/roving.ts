// 横に並んだ列（トップのお気に入り・最近コピーした画像）を、Tab では 1 回だけ止まり、中は矢印キーで動く作りにする（第2期 H5）。
// 列ごとに Tab が 12〜130 回止まり、一覧へたどり着くまでが長かったため（roving tabindex）。
// 列の中のボタン（画像と ☆）を順に並べ、最後に触ったものだけ tabIndex=0 にする。マウスで押したときも、そこを覚える
import { type RefObject, useEffect, useRef } from "react";

export function useRovingRow(ref: RefObject<HTMLElement | null>, deps: unknown[]) {
  const active = useRef(0);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const items = () => [...root.querySelectorAll<HTMLElement>("button")];
    const paint = () => {
      const list = items();
      if (active.current >= list.length) active.current = Math.max(0, list.length - 1);
      list.forEach((el, i) => {
        el.tabIndex = i === active.current ? 0 : -1;
      });
    };
    paint();
    const onFocus = (e: FocusEvent) => {
      const i = items().indexOf(e.target as HTMLElement);
      if (i >= 0 && i !== active.current) {
        active.current = i;
        paint();
      }
    };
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
