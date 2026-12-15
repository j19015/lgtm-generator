// お気に入り。ログインなしで使えるよう、ブラウザ（localStorage と Cookie）にだけ保存する。
// 「最近コピーした画像」（components/recent.ts）と同じ作り。Cookie には画像の ID だけを入れ、
// サーバーがそれを読んでトップの列を描く（開いた後で列を差し込むと、下の画像が押し下げられて動くため）。
// localStorage には列を描くための中身（文字・URL・Markdown）も持つ。Safari は JavaScript で書いた Cookie を
// 7 日で消すので、開くたびに localStorage から Cookie を書き直し、消えていたらそこから戻す。
import { useEffect, useState, useSyncExternalStore } from "react";
import { FAVORITES_COOKIE, FAVORITES_LIMIT, favoriteIdsFromCookie } from "../src/favorites";
import { isImageId } from "../src/ids";
import type { RecentImage } from "./recent";

export type FavoriteImage = RecentImage;
// Cookie にしか残っていない（localStorage が使えない）ものは、ID だけを持つ。
// そのときはトップの列に「この読み込みで入れたもの」を足せない（描く中身が無い）が、次に開けばサーバーが Cookie から描く
type Entry = { id: string } & Partial<FavoriteImage>;

const KEY = "lgtm:favorites";
const EVENT = "lgtm:favorites";

function isFull(x: Entry): x is FavoriteImage {
  return typeof x.caption === "string" && typeof x.imageUrl === "string" && typeof x.markdown === "string";
}

function readStored(): Entry[] | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return null;
    const list = JSON.parse(raw);
    // 配列でない値（{}・null など）は読めなかったものとして扱い、Cookie から戻す（空の配列として扱うと、Cookie まで消してしまう）
    return Array.isArray(list) ? list.filter((x) => x && isImageId(x.id)) : null;
  } catch {
    return null;
  }
}

function writeCookie(list: Entry[]) {
  const ids = list
    .slice(0, FAVORITES_LIMIT)
    .map((x) => x.id)
    .join(".");
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = ids
    ? `${FAVORITES_COOKIE}=${ids}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`
    : `${FAVORITES_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

// いまのお気に入り（入れた新しい順）。最初に読んだときに Cookie と localStorage をそろえる
let entries: Entry[] | null = null;
let ids: ReadonlySet<string> = new Set();
// 開いた時点で Cookie が消えていたのに localStorage には残っていたか（サーバーが列を描けなかった）
let cookieWasMissing = false;
// この読み込みで ☆ を押して入れた ID。トップの列に後から足すのはこれだけ
// （サーバーが描かなかった ID には、消えた・非公開になった画像もあるので足さない）
const addedNow = new Set<string>();

// 読むだけ（描画中に呼ばれるので、Cookie は書かない）
function load(): Entry[] {
  if (entries) return entries;
  const stored = readStored();
  const fromCookie = favoriteIdsFromCookie(document.cookie);
  entries = stored ?? fromCookie.map((id) => ({ id }));
  ids = new Set(entries.map((x) => x.id));
  cookieWasMissing = !!stored?.length && fromCookie.length === 0;
  return entries;
}

// Cookie の期限を延ばす（消えていたら戻す）。この読み込みで一度だけ、描画の後に呼ぶ
let refreshed = false;
function refreshCookie() {
  if (refreshed) return;
  refreshed = true;
  const list = load();
  const stored = readStored();
  if (stored && stored.length === list.length) writeCookie(list);
}

function save(next: Entry[]) {
  entries = next.slice(0, FAVORITES_LIMIT);
  ids = new Set(entries.map((x) => x.id));
  writeCookie(entries);
  try {
    localStorage.setItem(KEY, JSON.stringify(entries));
  } catch {
    // 保存できないブラウザ（プライベートモードなど）では Cookie だけで覚える
  }
  window.dispatchEvent(new Event(EVENT));
}

export function favoriteIds(): ReadonlySet<string> {
  load();
  return ids;
}

export type ToggleResult = "added" | "removed" | "full";

export function toggleFavorite(image: FavoriteImage): ToggleResult {
  const list = load();
  if (ids.has(image.id)) {
    save(list.filter((x) => x.id !== image.id));
    return "removed";
  }
  if (list.length >= FAVORITES_LIMIT) return "full";
  const { id, caption, imageUrl, markdown } = image;
  addedNow.add(id);
  save([{ id, caption, imageUrl, markdown }, ...list]);
  return "added";
}

// 外したものを、元の位置に戻す（トーストの「元に戻す」）
export function restoreFavorite(image: FavoriteImage, index: number): boolean {
  const list = load().filter((x) => x.id !== image.id);
  if (list.length >= FAVORITES_LIMIT) return false;
  const { id, caption, imageUrl, markdown } = image;
  save([...list.slice(0, index), { id, caption, imageUrl, markdown }, ...list.slice(index)]);
  return true;
}

// サーバーが「もう無い」と返した ID を外す（消えた画像が 60 枚の枠を使い続けないように）
function forget(gone: readonly string[]) {
  const list = load();
  const drop = new Set(gone);
  if (list.some((x) => drop.has(x.id))) save(list.filter((x) => !drop.has(x.id)));
}

// トップの列がいま出ているか（☆ を押したときの知らせの文言を選ぶため）
export function favoriteRowShown(): boolean {
  return !!pinned?.length;
}

export function favoriteIndex(id: string): number {
  return load().findIndex((x) => x.id === id);
}

function subscribe(onChange: () => void) {
  refreshCookie();
  // ほかのタブで変えたときも、☆ の状態を合わせる
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    entries = null;
    load();
    onChange();
  };
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

// その画像がお気に入りか。サーバーでは分からないので initial（トップの列なら true、ほかは false）で描き、
// 開いた直後に ☆ だけ塗り直す（段組みは動かない）
export function useIsFavorite(id: string, initial = false): boolean {
  return useSyncExternalStore(
    subscribe,
    () => favoriteIds().has(id),
    () => initial,
  );
}

// トップの「お気に入り」の列。最初はサーバーが Cookie から描いた列（initial）を使う。
// - 外したものはすぐ消す（押した場所の列なので）
// - 入れたものは、列が出ているときだけ先頭に足す。列が無いときに出すと、下の画像が押し下げられて動くので、
//   トップを開き直したとき（ほかのページから来たときも含む。ページが替わる時点なので、画面は動いて見えない）に出す
// - この読み込みのあいだは並びを入れ替えない（最近コピーした画像と同じ。戻ったときに段組みが動かないように）
let pinned: FavoriteImage[] | null = null;
let migrated = false;

export function useFavoriteRow(initial: FavoriteImage[], gone: readonly string[] = []): FavoriteImage[] {
  const [base, setBase] = useState<FavoriteImage[]>(() => {
    if (typeof window === "undefined") return initial;
    if (pinned === null) pinned = initial;
    // 列が無かったトップに、ほかのページで入れたものを持って戻ってきた。描き始める前なので、ここで出しても画面は動かない
    else if (pinned.length === 0) pinned = load().filter((x): x is FavoriteImage => addedNow.has(x.id) && isFull(x));
    return pinned;
  });
  const current = useSyncExternalStore(
    subscribe,
    () => load(),
    () => null,
  );

  // サーバーが「もう無い」と返した ID を、ブラウザから外す
  useEffect(() => {
    if (gone.length) forget(gone);
  }, [gone]);

  // Cookie が消えていて（Safari の 7 日）サーバーが列を描けなかったときだけ、localStorage の中身で一度だけ出す。
  // この読み込みで入れたもの（列が無いときに ☆ を押した）は、ほかのページから戻っても出さない（下の画像が押し下げられるため）
  useEffect(() => {
    if (migrated || base.length > 0) return;
    migrated = true;
    load();
    if (!cookieWasMissing) return;
    const stored = load().filter(isFull);
    if (stored.length === 0) return;
    pinned = stored;
    setBase(stored);
  }, []);

  if (current === null) return base;
  const live = new Set(current.map((x) => x.id));
  const shown = base.filter((x) => live.has(x.id));
  if (shown.length === 0) {
    // 全部外して列が消えた。もう一度入れても、この読み込みでは列を出し直さない（下の画像が押し下げられるため）
    if (base.length > 0) {
      pinned = [];
      setBase([]);
    }
    return shown;
  }
  const seen = new Set(shown.map((x) => x.id));
  // 足したものは先頭に置く。開き直したときの並び（入れた新しい順）と同じにするため（第2期 N16）。横の列なので下の画像は動かない
  const added = current.filter((x): x is FavoriteImage => !seen.has(x.id) && addedNow.has(x.id) && isFull(x));
  return [...added, ...shown];
}
