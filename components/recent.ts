// 最近コピーした画像。ログインなしで使えるよう、ブラウザ（localStorage と Cookie）にだけ保存する。
// Cookie には画像の ID だけを入れ、サーバーがそれを読んで一覧を描く（src/recent.ts）。
// 画面に出た後で一覧を差し込むと、リロードのたびに下の画像が押し下げられて動くため
import { useEffect, useState } from "react";
import { isImageId } from "../src/ids";
import { RECENT_COOKIE, RECENT_LIMIT, recentIdsFromCookie } from "../src/recent";

export type RecentImage = { id: string; caption: string; imageUrl: string; markdown: string };

const KEY = "lgtm:recent";
const LIMIT = RECENT_LIMIT;
const EVENT = "lgtm:recent";

export function readRecent(): RecentImage[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(list) ? list.filter((x) => x && isImageId(x.id) && typeof x.markdown === "string") : [];
  } catch {
    return [];
  }
}

function cookieIds(): string[] {
  return recentIdsFromCookie(document.cookie);
}

// list が空なら消す。そうでなければ、list の後ろに Cookie にだけ残っている ID を足す
// （localStorage が消された・使えないときに、サーバーが描く履歴まで 1 件に縮めないため）
function writeCookie(list: { id: string }[], keepOld = true) {
  const head = list.map((x) => x.id);
  const all = list.length && keepOld ? [...new Set([...head, ...cookieIds()])] : head;
  const ids = all.slice(0, LIMIT).join(".");
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = ids
    ? `${RECENT_COOKIE}=${ids}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`
    : `${RECENT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

function write(list: RecentImage[], keepOld = true) {
  writeCookie(list, keepOld);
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

// 消す前の中身（localStorage と Cookie の ID）。「元に戻す」で、そのまま書き戻す
export type RecentSnapshot = { list: RecentImage[]; ids: string[] };
export function snapshotRecent(): RecentSnapshot {
  return { list: readRecent(), ids: cookieIds() };
}

export function restoreRecent(snap: RecentSnapshot) {
  write(snap.list, false);
  writeCookie(snap.ids.map((id) => ({ id })), false);
}

// 履歴を全部消す
export function clearRecent() {
  write([], false);
}

// 画面に出す用。最初はサーバーが Cookie から描いた一覧（initial）をそのまま使う。
// この読み込み（リロード）のあいだは、最初にトップを描いた時点の列を覚えておき、コピーしても、ページを行き来しても
// 列を入れ替えない（押した画像が指の下で入れ替わらず、戻ったときに段組みも動かない）。入れ替わるのは次のリロードのとき（Koki さんの提案）。
// モジュールの変数なので、リロードすると空に戻る。サーバーでは使わない（リクエストをまたいで残るため）。
// Cookie を使う前から localStorage に履歴があった人だけ、一度 Cookie に写して画面にも出す
let pinned: RecentImage[] | null = null;
let migrated = false;

export function useRecent(initial: RecentImage[]): [RecentImage[], (list: RecentImage[]) => void] {
  const [list, setListState] = useState(() => {
    if (typeof window === "undefined") return initial;
    pinned ??= initial;
    return pinned;
  });
  const setList = (next: RecentImage[]) => {
    pinned = next;
    setListState(next);
  };
  useEffect(() => {
    // 写すのはこの読み込みで一度だけ（Cookie を書けないブラウザで、戻るたびに列が入れ替わらないように）
    if (migrated || cookieIds().length) return;
    migrated = true;
    const stored = readRecent();
    if (stored.length === 0) return;
    writeCookie(stored);
    setList(stored);
  }, []);
  return [list, setList];
}
