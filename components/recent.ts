// 最近コピーした画像。ログインなしで使えるよう、ブラウザ（localStorage）にだけ保存する
import { useEffect, useState } from "react";

export type RecentImage = { id: string; caption: string; imageUrl: string; markdown: string };

const KEY = "lgtm:recent";
const LIMIT = 12;
const EVENT = "lgtm:recent";

export function readRecent(): RecentImage[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((x) => x && typeof x.id === "string" && typeof x.markdown === "string") : [];
  } catch {
    return [];
  }
}

function write(list: RecentImage[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, LIMIT)));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // 保存できないブラウザ（プライベートモードなど）では覚えないだけ
  }
}

export function rememberCopy(image: RecentImage) {
  const { id, caption, imageUrl, markdown } = image;
  write([{ id, caption, imageUrl, markdown }, ...readRecent().filter((x) => x.id !== id)]);
}

// 消えた画像（非公開になったものなど）を一覧から外す
export function forgetCopy(id: string) {
  write(readRecent().filter((x) => x.id !== id));
}

// 画面に出す用。サーバーでの描画とずれないよう、読み込むのは画面に出た後
export function useRecent(): RecentImage[] | null {
  const [list, setList] = useState<RecentImage[] | null>(null);
  useEffect(() => {
    const sync = () => setList(readRecent());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return list;
}
