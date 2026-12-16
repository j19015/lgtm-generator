// 横に並んだ列（トップのお気に入り・最近コピーした画像）を、Tab では 1 回だけ止まり、中は矢印キーで動く作りにする（第2期 H5）。
// 列ごとに Tab が 12〜130 回止まり、一覧へたどり着くまでが長かったため（roving tabindex）。
// 列の中のボタンとリンク（画像・☆・詳細）を順に並べ、最後に触ったものだけ tabIndex=0 にする。マウスで押したときも、そこを覚える。
// 覚えるのは位置ではなく要素（外す・戻す・先頭に足すで並びが変わっても、止まる所がずれないように）
import { type RefObject, useEffect, useRef } from "react";

export function useRovingRow(ref: RefObject<HTMLElement | null>, deps: unknown[], describedBy?: string) {
  const active = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const items = () => [...root.querySelectorAll<HTMLElement>("button, a")];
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

// ギャラリーのカードの一覧を、矢印キーで動けるグリッドにする（第2期 H12）。
// Tab で止まるのは「いまのカード」の 3 つ（画像・☆・詳細）だけにし、ほかのカードへは矢印キーで移る（24 枚で 72 回 → 3 回）。
// ☆ と詳細は Tab で行けるまま残す（キーの組み合わせを覚えなくても使えるように）。
// 左右で前後のカード、上下で上下の段の同じ列、Home・End で最初と最後。移った先は画像のボタン
export function useRovingGrid(ref: RefObject<HTMLElement | null>, deps: unknown[], describedBy?: string) {
  const active = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const cards = () => [...root.querySelectorAll<HTMLElement>(".card")];
    const setStops = (card: Element, on: boolean) => {
      for (const el of card.querySelectorAll<HTMLElement>("button, a")) el.tabIndex = on ? 0 : -1;
    };
    // 中身が変わったときだけ全部を塗り直す。フォーカスが動いたときは、前と今のカードだけを替える（カードが数百枚になっても軽く）
    const list = cards();
    if (list.length === 0) return;
    if (!active.current || !active.current.isConnected || !list.includes(active.current)) active.current = list[0];
    for (const card of list) {
      setStops(card, card === active.current);
      if (describedBy) card.querySelector(".card__hit")?.setAttribute("aria-describedby", describedBy);
    }
    const onFocus = (e: FocusEvent) => {
      const card = (e.target as HTMLElement | null)?.closest<HTMLElement>(".card");
      if (!card || card === active.current || !root.contains(card)) return;
      if (active.current?.isConnected) setStops(active.current, false);
      active.current = card;
      setStops(card, true);
    };
    // 段の中の列の数（同じ高さに並んでいるカードの数）
    const columns = (list: HTMLElement[]) => {
      const top = list[0].offsetTop;
      const n = list.findIndex((c) => c.offsetTop !== top);
      return n < 0 ? list.length : n;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const card = (e.target as HTMLElement | null)?.closest<HTMLElement>(".card");
      if (!card) return;
      const list = cards();
      const i = list.indexOf(card);
      if (i < 0) return;
      const cols = columns(list);
      const next =
        e.key === "ArrowRight"
          ? Math.min(list.length - 1, i + 1)
          : e.key === "ArrowLeft"
            ? Math.max(0, i - 1)
            : e.key === "ArrowDown"
              ? i + cols
              : e.key === "ArrowUp"
                ? i - cols
                : e.key === "Home"
                  ? 0
                  : e.key === "End"
                    ? list.length - 1
                    : null;
      if (next === null) return;
      e.preventDefault();
      // 上下に段が無ければ動かない（最後の段が短いとき、横のカードへずれないように）
      if (next < 0 || next >= list.length || next === i) return;
      const hit = list[next].querySelector<HTMLElement>(".card__hit");
      hit?.focus({ preventScroll: true });
      hit?.scrollIntoView({ block: "nearest" });
    };
    root.addEventListener("focusin", onFocus);
    root.addEventListener("keydown", onKey);
    return () => {
      root.removeEventListener("focusin", onFocus);
      root.removeEventListener("keydown", onKey);
    };
  }, deps);
}
