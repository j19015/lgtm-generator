import { Link, useNavigation, useRouter } from "@void/react";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { afterCopy, copyMarkdown, thumbOf, toast } from "../components/clipboard";
import { CopyStamp } from "../components/CopyStamp";
import { type Lang, localePath, useLang } from "../components/i18n";
import { FavoriteButton } from "../components/FavoriteButton";
import { useFavoriteRow } from "../components/favorites";
import { useRovingGrid, useRovingRow } from "../components/roving";
import { ImageCard } from "../components/ImageCard";
import { markFromGallery } from "../components/from-gallery";
import { type RecentImage, clearRecent, recentFormatOf, restoreRecent, snapshotRecent, useRecent, useRecentIds } from "../components/recent";
import { whoOf } from "../components/who";
import { type CopyFormat, formatLabel } from "../components/copy-formats";
import { CAPTION_GROUPS, type CaptionGroup } from "../src/captions";
import { type Filter, JA_WORDS, filterParams, isFiltered } from "../src/filter";
import { GALLERY_DEFAULT_SORT, isGalleryPath, tagPagePath } from "../src/gallery-sort";
import { TAGS, type Tag, tagLabel, tagPageTitle } from "../src/tags";
import type { PublicImage } from "../src/present";
import type { Props } from "./index.server";
import "./first-visit.css";
import "./tag-row.css";

type GalleryPath = "/" | `/?${string}` | `/tags/${string}`;

// 並び順と絞り込みを合わせた URL。よく使われている順・絞り込みなしなら "/" だけにする（英語版は "/en"）。
// タグはパスに置く（/tags/cat?sort=new）。タグごとのページを検索の入り口にするため
function galleryHrefFor(sort: string, seed: number | null, filter: Filter, lang: Lang): GalleryPath {
  return localePath(lang, galleryPath(sort, seed, filter));
}

function galleryPath(sort: string, seed: number | null, filter: Filter): GalleryPath {
  const p = new URLSearchParams();
  if (sort !== GALLERY_DEFAULT_SORT) p.set("sort", sort);
  if (sort === "random" && seed !== null) p.set("seed", String(seed));
  const f = filterParams({ ...filter, tag: null });
  const qs = [p.toString(), f].filter(Boolean).join("&");
  if (filter.tag) return `${tagPagePath(filter.tag)}${qs ? `?${qs}` : ""}`;
  return qs ? `/?${qs}` : "/";
}

// 「もっと見る」で足した分。詳細を開いて戻ったときに、同じ枚数まで並べ直すために覚えておく（H1）。
// この読み込みのあいだだけ持つ（再読み込みで消える）。並び順や絞り込みが違えば使わない
let extended: { view: string; list: PublicImage[]; page: number; more: boolean } | null = null;
// 最後に開いた詳細へのリンク。戻ってきたとき、フォーカスをそのカードへ返す（body に落ちると、キーボードで居場所を失う）
let openedDetail: string | null = null;
// 最近の列から外すお気に入り（この読み込みで最初に列に出したもの。第2期 N15）
let favAtLoad: Set<string> | null = null;
const SORT_SAID: Record<Lang, Record<string, string>> = {
  ja: { new: "新着順に並べました", popular: "よく使われている順に並べました", random: "シャッフルしました" },
  en: { new: "Sorted by newest", popular: "Sorted by most used", random: "Shuffled" },
};
// ブラウザの「戻る・進む」でトップに来たか。足した分とフォーカスを戻すのは、このときだけ
// （ロゴやメニューから来たときは、新しい 1 ページ目を見せる。作った・投稿した画像も出るように）
let cameBack = false;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    cameBack = isGalleryPath(location.pathname);
  });
}

export default function Gallery({
  sort,
  seed,
  filter,
  total,
  images,
  hasMore,
  recent: initialRecent,
  favorites: initialFavorites,
  goneFavorites,
  seen,
  tagPage,
}: Props) {
  const router = useRouter();
  const lang = useLang();
  const en = lang === "en";
  // この画面の中の URL は、いまの言語のギャラリーに向ける
  const galleryHref = (sort: string, seed: number | null, filter: Filter) => galleryHrefFor(sort, seed, filter, lang);
  // 並び・種・言葉・文字の組（言葉に「:」が入っても区切りが崩れないよう JSON にする）
  const view = JSON.stringify([sort, seed, filter.q, filter.caption ?? null, filter.tag ?? null]);
  // 戻ってきたときは、足した分まで最初から描く（描き始める前にそろえるので、スクロール位置も合う）
  // 戻ってきたときだけ使う。サーバーの 1 ページ目と頭がそろわないとき（並びが変わった）は使わない
  const kept = typeof window !== "undefined" && cameBack && extended?.view === view && extended.list[0]?.id === images[0]?.id ? extended : null;
  const [list, setList] = useState<PublicImage[]>(kept?.list ?? images);
  const [page, setPage] = useState(kept?.page ?? 1);
  const [more, setMore] = useState(kept?.more ?? hasMore);
  const [loading, setLoading] = useState(false);

  // 並び順を切り替えたとき・シャッフルし直したとき（ページの props が変わったとき）に一覧を差し替える
  const filtered = isFiltered(filter);

  // ギャラリーの並びや絞り込みを読み込んでいるあいだは、一覧を少し薄くして「押した」が伝わるようにする
  // （すぐ終わるときは CSS の遅延で薄くならない）
  const navigation = useNavigation();
  const busy = navigation.state === "loading" && isGalleryPath(navigation.location?.pathname ?? "");
  // スマホでは検索の行を畳んでおき、虫眼鏡で開く。絞り込んでいるときは開いたまま
  // タグだけで絞っているとき（タグごとのページ）は開かない。タグは下のタグの列で選んでいるため
  const searching = filter.q !== "" || filter.caption !== null;
  const [finderOpen, setFinderOpen] = useState(searching);
  const inputRef = useRef<HTMLInputElement>(null);
  const [shownView, setShownView] = useState(view);
  // 読み上げで知らせる文（並び順を替えた・足した枚数）
  // n は同じ文が続いても読まれるよう、要素を作り直すための番号
  const [announce, setAnnounceState] = useState({ text: "", n: 0 });
  const setAnnounce = (text: string) => setAnnounceState((a) => ({ text, n: a.n + 1 }));
  const [q, setQ] = useState(filter.q);
  if (shownView !== view) {
    // 並び順を替えたことを読み上げる（一覧が入れ替わっても、何も読まれなかった。第2期 A12）
    // 言葉や文字の絞り込みだけを替えたときは読まない（件数は別の所が読む）。シャッフルし直したとき（種だけ変わった）は読む
    const [prevSort, prevSeed, prevQ, prevCaption, prevTag] = JSON.parse(shownView) as [string, number | null, string, string | null, string | null];
    const sameFilter = prevQ === filter.q && prevCaption === (filter.caption ?? null) && prevTag === (filter.tag ?? null);
    if (prevSort !== sort || (sort === "random" && prevSeed !== seed && sameFilter)) setAnnounce(SORT_SAID[lang][sort]);
    setShownView(view);
    // 並びや絞り込みを替えたら、足した分は捨てる（戻ったとき、離れた並びの古い分を出さない）
    extended = null;
    setList(images);
    setPage(1);
    setMore(hasMore);
    setQ(filter.q);
    if (searching) setFinderOpen(true);
  }
  function toggleFinder() {
    const next = !finderOpen;
    setFinderOpen(next);
    if (next) requestAnimationFrame(() => inputRef.current?.focus());
  }

  // 「おまかせでコピー」で使う1枚を先に選んでおく。タグを選んでいるときは、そのタグの中から（「猫だけおまかせ」）。
  // 参考: GIPHY の Random API の tag、Cat as a service の /cat/:tag。検索の言葉や文字の絞り込みは使わない（索引で引けるタグだけ）
  const randomTag = filter.tag;
  const nextRandom = useRef<{ tag: Tag | null; image: PublicImage } | null>(null);
  async function fetchRandom(tag: Tag | null): Promise<PublicImage | null> {
    try {
      const res = await fetch(tag ? `/api/images/random?tag=${tag}` : "/api/images/random");
      if (!res.ok) return null;
      return ((await res.json()) as { image: PublicImage }).image;
    } catch {
      return null;
    }
  }
  function pickRandom(tag: Tag | null) {
    // コピーを待つあいだにタグを替えていたら、替えた先の先読みを消さない
    if (tag !== latestTag.current) return;
    nextRandom.current = null;
    fetchRandom(tag).then((image) => {
      // 届く前にタグを替えていたら捨てる（替えた先の分は、替えたときに読み始めている）
      if (image && tag === latestTag.current) nextRandom.current = { tag, image };
    });
  }
  // タグを選んでいるときは、ボタンの名前でもそのタグから選ぶと伝える
  const randomLabel = randomTag
    ? en
      ? `Copy a random one from ${tagLabel(randomTag, "en")}`
      : `#${tagLabel(randomTag, "ja")} からおまかせ`
    : en
      ? "Copy a random one"
      : "おまかせでコピー";
  const latestTag = useRef(randomTag);
  latestTag.current = randomTag;
  useEffect(() => pickRandom(randomTag), [randomTag]);

  const gridRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const href = openedDetail;
    const back = cameBack;
    openedDetail = null;
    cameBack = false;
    if (!href || !back) return;
    // レイアウトの「ページが替わったら本文へ」より後に動かすため、次のフレームで
    requestAnimationFrame(() => {
      const active = document.activeElement;
      if (active && active !== document.body && active.id !== "main") return;
      gridRef.current?.querySelector<HTMLElement>(`.card__more[href="${CSS.escape(href)}"]`)?.focus({ preventScroll: true });
    });
  }, []);
  const firstNew = useRef<number | null>(null);
  useEffect(() => {
    if (firstNew.current === null) return;
    gridRef.current?.querySelectorAll<HTMLElement>(".card__hit")[firstNew.current]?.focus({ preventScroll: true });
    firstNew.current = null;
  }, [list]);

  async function loadMore() {
    setLoading(true);
    try {
      const seedParam = seed === null ? "" : `&seed=${seed}`;
      const f = filterParams(filter);
      const res = await fetch(`/api/images?sort=${sort}${seedParam}&page=${page + 1}${f ? `&${f}` : ""}`);
      const data = (await res.json()) as { images: PublicImage[]; nextPage: number | null };
      // 足した最初の画像へフォーカスを移す（最後の読み込みでボタンが消えても、居場所を失わないように）
      firstNew.current = list.length;
      // 読んでいるあいだに並びが動くと（新しい公開・コピー数の変化）、同じ画像が次のページにも来る。重ねて出さない
      const seen = new Set(list.map((i) => i.id));
      const added = data.images.filter((i) => !seen.has(i.id));
      const nextList = [...list, ...added];
      setList(nextList);
      setPage(page + 1);
      setMore(data.nextPage !== null);
      extended = { view, list: nextList, page: page + 1, more: data.nextPage !== null };
      // 同じ文だと読み上げが変化に気づかないので、合計も入れる
      setAnnounce(
        en ? `Added ${added.length} images (${list.length + added.length} in total)` : `${added.length}枚を追加しました（全${list.length + added.length}枚）`,
      );
    } catch {
      toast(en ? "Couldn’t load more images" : "読み込めませんでした", "error");
    } finally {
      setLoading(false);
    }
  }

  // 押すたびに新しい種で並べ直す。URL に種が残るので、戻る・共有でも同じ並びになる
  // 次の種は先に決めておき、ボタンにカーソルを置いた・触れた時点でその並びを読み始める（リンクの先読みと同じ）
  const nextSeed = useRef(0);
  function shuffleHref() {
    if (!nextSeed.current) nextSeed.current = 1 + Math.floor(Math.random() * 2147483646);
    return galleryHref("random", nextSeed.current, filter);
  }
  function prefetchShuffle() {
    router.prefetch(shuffleHref()).catch(() => {});
  }
  function shuffle() {
    const href = shuffleHref();
    nextSeed.current = 0;
    router.visit(href, { preserveScroll: true });
  }

  // 言葉は Enter（または「探す」）で確定する。打つたびに読み直すと、日本語の変換中に画面が動く
  function submitSearch(e: FormEvent) {
    e.preventDefault();
    // 指で使う画面では、キーボードを閉じて結果を見せる
    if (window.matchMedia("(pointer: coarse)").matches) inputRef.current?.blur();
    router.visit(galleryHref(sort, seed, { ...filter, q: q.replace(/\s+/g, " ").trim() }), { preserveScroll: true });
  }
  // 文字を切り替えるときは、入力欄に打ってまだ確定していない言葉も引き継ぐ
  function captionHref(caption: CaptionGroup | null) {
    return galleryHref(sort, seed, { q: q.replace(/\s+/g, " ").trim(), caption, tag: filter.tag });
  }
  // タグも同じく、打ちかけの言葉と文字の絞り込みを引き継ぐ。選んでいるタグをもう一度押すと外す
  function tagHref(tag: Tag | null) {
    return galleryHref(sort, seed, { q: q.replace(/\s+/g, " ").trim(), caption: filter.caption, tag });
  }
  // スマホでは列を横にずらして見るので、選んでいるタグが画面の外にあれば見える所までずらす（ページは動かさない）
  const tagListRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const list = tagListRef.current;
    const chip = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!list || !chip) return;
    const left = chip.getBoundingClientRect().left - list.getBoundingClientRect().left + list.scrollLeft;
    if (left < list.scrollLeft || left + chip.offsetWidth > list.scrollLeft + list.clientWidth) list.scrollLeft = left - 16;
  }, [filter.tag]);
  function pickCaption(caption: CaptionGroup | null) {
    router.visit(captionHref(caption), { preserveScroll: true });
  }

  async function copyRandom() {
    const tag = latestTag.current;
    // Safari は、押してから通信を待つとコピーを許さない。先に1枚選んでおき、押した瞬間にコピーする
    const ready = nextRandom.current;
    const picked = ready && ready.tag === tag ? ready.image : null;
    nextRandom.current = null;
    // 何が入ったか見えるよう、トーストに画像の見本と「別の1枚」を出す
    const opts = { thumb: true, action: { label: en ? "Another one" : "別の1枚", run: copyRandom } };
    const none = () => toast(tag ? (en ? "No images with this tag yet" : "このタグの画像はまだありません") : en ? "No images yet" : "まだ画像がありません", "error");
    if (picked) {
      await copyMarkdown(picked, opts);
      // コピーで最近の Cookie が書き変わった後に次を選ぶ（いまの1枚を次でまた引かないように）
      pickRandom(tag);
      return;
    }
    // 先読みがまだ届いていない（遅い回線で開いてすぐ、「別の1枚」を続けて押した）とき。
    // ClipboardItem に Promise を渡すと、押した瞬間に書き込みを始め、中身は届いてから入る。Safari もこの形なら許す（第2期 S6）
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      const fetched = fetchRandom(tag);
      // 画像が無い・取れないときは書き込みを断らせる（クリップボードを空の文字で上書きしない）
      const blob = fetched.then((img) => {
        if (!img) throw new Error("no image");
        return new Blob([img.markdown], { type: "text/plain" });
      });
      blob.catch(() => {});
      const ok = await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]).then(
        () => true,
        () => false,
      );
      // 書き込みが先に断られても、画像は届くのを待ってから決める
      const got = await fetched;
      if (!got) return none();
      if (ok) afterCopy(got, opts);
      else await copyMarkdown(got, opts);
      pickRandom(tag);
      return;
    }
    const image = await fetchRandom(tag);
    if (!image) return none();
    await copyMarkdown(image, opts);
    pickRandom(tag);
  }

  // キーボードのショートカット（第2期 H11）。GitHub と同じく「/」で検索欄へ移る。入力欄の外で、修飾キーなしのときだけ効く。
  // 1 文字のキーでコピーまでする「r」は入れない（音声入力や押し間違いで、黙ってクリップボードが替わるため。WCAG 2.1.4）。
  // 一覧は /about の「キーボードで使う」に載せている
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.repeat || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      setFinderOpen(true);
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // 最近コピーした画像があれば「2回目以降の人」とみなす。サーバーが Cookie から描くので、開いた後に段組みが変わらない。
  // 見ている途中にコピーしても、ほかのページへ行って戻っても、ここは次のリロードまで変えない
  const [recent, setRecent] = useRecent(initialRecent);
  // 最近の列でも、押した画像にカードと同じスタンプを押す
  const [stamped, setStamped] = useState<{ id: string; n: number } | null>(null);
  // 説明を畳むかは開いた時点で決め、並べ替えやシャッフルで読み直しても変えない（変えると上の段組みが動く）。
  // 変わるのは、Cookie を使う前の履歴を一度だけ写したときだけ
  // お気に入りの列も同じく、サーバーが Cookie から描く。外したものはすぐ消え、入れたものは列が出ているときだけ先頭に足す
  const favorites = useFavoriteRow(initialFavorites, goneFavorites);
  // カードの ☆ を、サーバーが Cookie で知っている状態で描く（第2期 H17）
  const favoriteSet = new Set(initialFavorites.map((x) => x.id));
  // 最近コピーした画像のカードに印を付ける（第2期 H14）
  const usedIds = useRecentIds(initialRecent.map((x) => x.id));
  // お気に入りの列に出ている画像は、最近の列から外す（同じ 1 枚が 2 列に並んでギャラリーが下がるため、第2期 N15）。
  // 外すのは、この読み込みで最初にお気に入りの列に出したものだけ（列と同じく次のリロードまで変えない。ほかのページで ☆ を
  // 押して戻っても、どちらの列からも消えることがないように）。全部がお気に入りなら、「履歴を消す」を残すため外さない
  // サーバーではリクエストごとに作る（モジュールの変数はほかの人のリクエストと共有になるため）
  const hideInRecent = typeof window === "undefined" ? new Set(favorites.map((x) => x.id)) : (favAtLoad ??= new Set(favorites.map((x) => x.id)));
  const notFav = recent.filter((x) => !hideInRecent.has(x.id));
  const recentShown = notFav.length > 0 ? notFav : recent;
  // 列の ☆ で外すと押したボタンが消えるので、フォーカスを次（なければ前）の ☆ へ移す。最後の 1 枚なら並び順のタブへ
  const favListRef = useRef<HTMLUListElement>(null);
  const recentListRef = useRef<HTMLUListElement>(null);
  useRovingRow(favListRef, [favorites], "row-keys");
  useRovingRow(recentListRef, [recent], "row-keys");
  useRovingGrid(gridRef, [list], "grid-keys");
  function focusAfterRemove(id: string) {
    const i = favorites.findIndex((x) => x.id === id);
    const next = favorites[i + 1] ?? favorites[i - 1];
    const stars = favListRef.current?.querySelectorAll<HTMLElement>(".fav--row");
    const target = next ? stars?.[favorites.indexOf(next)] : document.querySelector<HTMLElement>(".tabs a");
    target?.focus();
  }
  // 畳むのは、トップでコピーしたことがある（seen）か、お気に入りがあるか、最近コピーが 2 件以上あるとき。
  // PR から詳細ページに来て 1 回コピーしただけの人には、まだ説明を見せる（第2期 N5）。
  // 履歴を消しても seen は残るので、毎日使う人に初めての人向けの画面が戻らない（第2期 H21）
  const returningNow = seen || recent.length >= 2 || favorites.length > 0;
  const [returning, setReturning] = useState(returningNow);
  if (!returning && returningNow) setReturning(true);
  function forgetAll() {
    // 戻すときは、画面の列ではなく保存していた中身（この訪問でコピーした分も含む）を戻す
    const shown = recent;
    const saved = snapshotRecent();
    clearRecent();
    // キーボードで押したときは、消えるボタンの代わりに並び順のタブへフォーカスを移す（第2期 H8）。
    // 「元に戻す」から Esc で戻るときも、ここへ戻る
    if (document.activeElement?.id === "recent-clear") document.querySelector<HTMLElement>(".tabs a")?.focus({ preventScroll: true });
    setRecent([]);
    toast(en ? "Cleared your history" : "履歴を消しました", "ok", {
      action: {
        label: en ? "Undo" : "元に戻す",
        undo: true,
        run: () => {
          restoreRecent(saved);
          setRecent(shown);
          router.flushAll();
        },
      },
    });
    // 先読みしておいたトップには消す前の列が入っているので、捨てて読み直させる
    router.flushAll();
  }

  return (
    <>
      {tagPage ? (
        // タグごとのページ（/tags/cat）。検索から来た人に、何のページかと使い方を先に見せる
        <section className="intro intro--compact intro--tag">
          <div>
            <h1 className="intro__title">{tagPageTitle(tagPage, lang)}</h1>
            <p className="intro__lead">
              {/* 言葉や文字でさらに絞ったときの件数は、下の絞り込みの行に出す */}
              {!searching && (en ? `${total ?? 0} ${total === 1 ? "image" : "images"}. ` : `${total ?? 0}枚。`)}
              {en ? "Click one to copy Markdown you can paste into GitHub." : "画像を押すと、GitHub に貼れる Markdown がコピーされます。"}
            </p>
          </div>
          <div className="intro__actions">
            <button type="button" className="btn btn--ink" onClick={copyRandom}>
              {randomLabel}
            </button>
            <Link href={localePath(lang, "/create")} className="btn btn--line">
              {en ? "Make one from a photo" : "写真から作る"}
            </Link>
          </div>
        </section>
      ) : returning ? (
        // 2回目からは、説明を1行に畳んで画像を先に見せる
        <section className="intro intro--compact">
          <h1 className="intro__title">{en ? "LGTM images, straight into your PR." : "LGTM 画像を、PR にそのまま。"}</h1>
          <div className="intro__actions">
            <button type="button" className="btn btn--ink" onClick={copyRandom}>
              {randomLabel}
            </button>
            <Link href={localePath(lang, "/create")} className="btn btn--line">
              {en ? "Make one from a photo" : "写真から作る"}
            </Link>
          </div>
        </section>
      ) : (
        <section className="intro">
          {en ? (
            <h1 className="intro__title">
              LGTM images,
              <br />
              straight into your PR.
            </h1>
          ) : (
            <h1 className="intro__title">
              LGTM 画像を、
              <br />
              PR にそのまま。
            </h1>
          )}
          <div className="intro__body">
            {en ? (
              <p>
                Click an image to copy Markdown you can paste into GitHub.
                <br />
                Can’t decide? Copy a random one.
              </p>
            ) : (
              <p>
                画像を押すと、GitHub に貼れる Markdown がコピーされます。
                <br />
                迷ったら「おまかせ」で1枚どうぞ。
              </p>
            )}
            <div className="intro__actions">
              <button type="button" className="btn btn--ink" onClick={copyRandom}>
                {randomLabel}
              </button>
              <Link href={localePath(lang, "/create")} className="btn btn--line">
                {en ? "Make one from a photo" : "写真から作る"}
              </Link>
            </div>
            {/* いま PR を開いていない人には、あとで PR の画面から使う道を 1 行だけ。拡張はパソコンの Chrome 用なので、タッチの画面では出さない */}
            <p className="intro__later">
              {en ? "Reviewing on GitHub? " : "GitHub の PR 画面から選ぶなら "}
              <Link href={localePath(lang, "/extension")}>{en ? "Get the Chrome extension" : "Chrome 拡張"}</Link>
            </p>
          </div>
        </section>
      )}

      {(favorites.length > 0 || recentShown.length > 0) && (
        <p id="row-keys" className="sr-only">
          {en ? "Use the left and right arrow keys to move within a row" : "列の中は左右の矢印キーで移動できます"}
        </p>
      )}
      {favorites.length > 0 && (
        <section className="recent recent--fav" aria-labelledby="fav-title">
          <div className="recent__head">
            <h2 id="fav-title" className="recent__title">
              {en ? "Favorites" : "お気に入り"}
            </h2>
            <span className="recent__count">{en ? `${favorites.length} saved in this browser` : `${favorites.length}枚・このブラウザに保存`}</span>
          </div>
          <ul className="recent__list" ref={favListRef}>
            {favorites.map((img) => (
              <RowCell
                key={img.id}
                image={img}
                stampKey={`fav:${img.id}`}
                stamped={stamped}
                onCopied={(key) => setStamped((s) => ({ id: key, n: (s?.n ?? 0) + 1 }))}
                onStampDone={() => setStamped(null)}
              >
                <FavoriteButton image={img} variant="row" beforeRemove={() => focusAfterRemove(img.id)} />
              </RowCell>
            ))}
          </ul>
        </section>
      )}

      {recentShown.length > 0 && (
        <section className="recent" aria-labelledby="recent-title">
          <div className="recent__head">
            <h2 id="recent-title" className="recent__title">
              {en ? "Recently copied" : "最近コピーした画像"}
            </h2>
            <button type="button" id="recent-clear" className="linkish" onClick={forgetAll}>
              {en ? "Clear history" : "履歴を消す"}
            </button>
          </div>
          <ul className="recent__list" ref={recentListRef}>
            {recentShown.map((img) => (
              <RowCell
                key={img.id}
                image={img}
                again
                stampKey={img.id}
                stamped={stamped}
                onCopied={(key) => setStamped((s) => ({ id: key, n: (s?.n ?? 0) + 1 }))}
                onStampDone={() => setStamped(null)}
              />
            ))}
          </ul>
        </section>
      )}

      <div className="toolbar">
        <div className="tabs" role="group" aria-label={en ? "Sort" : "並び順"}>
          {/* 既定は「よく使われている」。初めての人が、使われてきた画像から選べるように先に置く */}
          <Link href={galleryHref("popular", null, filter)} preserveScroll className="tab" aria-current={sort === "popular" ? "page" : undefined}>
            {en ? "Popular" : "よく使われている"}
          </Link>
          <Link href={galleryHref("new", null, filter)} preserveScroll className="tab" aria-current={sort === "new" ? "page" : undefined}>
            {en ? "New" : "新着"}
          </Link>
          <button
            type="button"
            className="tab tab--shuffle"
            onClick={shuffle}
            onPointerEnter={prefetchShuffle}
            onFocus={prefetchShuffle}
            aria-current={sort === "random" ? "page" : undefined}
            title={sort === "random" ? (en ? "Shuffle again" : "もう一度シャッフルします") : en ? "Shuffle the images" : "画像の並びをシャッフルします"}
          >
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path
                d="M1.5 4h2.6c1.3 0 2.1.5 2.9 1.6l2 2.8c.8 1.1 1.6 1.6 2.9 1.6h2.6M1.5 12h2.6c1.3 0 2.1-.5 2.9-1.6M9 5.6c.8-1.1 1.6-1.6 2.9-1.6h2.6M12.6 2l1.9 2-1.9 2M12.6 10l1.9 2-1.9 2"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {en ? "Shuffle" : "シャッフル"}
          </button>
        </div>
        <button
          type="button"
          className="finder-toggle"
          onClick={toggleFinder}
          aria-expanded={finderOpen}
          aria-controls="finder"
          aria-label={en ? "Search images" : "画像を探す"}
        >
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path d="M10.4 10.4 14 14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        </button>
        <div id="finder" className={finderOpen ? "finder finder--open" : "finder"}>
          <form className="finder__search" role="search" action={localePath(lang, "/")} method="get" onSubmit={submitSearch}>
            {sort !== GALLERY_DEFAULT_SORT && <input type="hidden" name="sort" value={sort} />}
            {sort === "random" && seed !== null && <input type="hidden" name="seed" value={seed} />}
            {filter.caption && <input type="hidden" name="caption" value={filter.caption} />}
            {filter.tag && <input type="hidden" name="tag" value={filter.tag} />}
            <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" className="finder__icon">
              <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.4" />
              <path d="M10.4 10.4 14 14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              ref={inputRef}
              name="q"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              // Esc は入力欄を、いま絞り込んでいる言葉に戻す（ブラウザの既定だと欄だけ空になり、一覧とずれる。第2期 H18）
              onKeyDown={(e) => {
                if (e.key === "Escape" && q !== filter.q) {
                  e.preventDefault();
                  setQ(filter.q);
                }
              }}
              placeholder={en ? "cat, otter, or a name" : "ねこ、cat、作者名"}
              aria-label={en ? "Search images" : "画像を探す"}
              aria-keyshortcuts="/"
              maxLength={60}
              className="finder__input"
              enterKeyHint="search"
            />
            <button type="submit" className="finder__submit">
              {en ? "Search" : "探す"}
            </button>
          </form>
          {/* スマホでは場所を取らないよう、文字の切り替えを1つの選択肢にまとめる（CSS で出し分ける） */}
          <span className="finder__pick">
            <select
              aria-label={en ? "Filter by caption" : "文字で絞り込む"}
              value={filter.caption ?? ""}
              onChange={(e) => pickCaption((e.target.value || null) as CaptionGroup | null)}
            >
              <option value="">{en ? "Caption: all" : "文字: すべて"}</option>
              {(Object.keys(CAPTION_GROUPS) as CaptionGroup[]).map((key) => (
                <option key={key} value={key}>
                  {CAPTION_GROUPS[key].label}
                </option>
              ))}
            </select>
            <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
              <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <div className="finder__captions" role="group" aria-label={en ? "Filter by caption" : "文字で絞り込む"}>
            {/* JavaScript が無くても切り替えられるよう、リンクにする */}
            <Link href={captionHref(null)} preserveScroll className="seg" aria-current={filter.caption === null ? "true" : false}>
              {en ? "All" : "すべて"}
            </Link>
            {(Object.keys(CAPTION_GROUPS) as CaptionGroup[]).map((key) => (
              <Link
                key={key}
                href={captionHref(filter.caption === key ? null : key)}
                preserveScroll
                className="seg seg--display"
                aria-current={filter.caption === key ? "true" : false}
              >
                {CAPTION_GROUPS[key].label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* タグの列。決まった語（src/tags.ts）を並べ、押すとそのタグの画像だけにする。スマホでも畳まず、横にずらして見る。
          Tenor・GIPHY のカテゴリの列と同じく、何と打てばよいか分からない人の入り口にする */}
      <nav className="tag-row" aria-label={en ? "Browse by tag" : "タグで探す"}>
        <ul className="tag-row__list" ref={tagListRef}>
          {TAGS.map((t) => (
            <li key={t.key}>
              <Link
                href={tagHref(filter.tag === t.key ? null : t.key)}
                preserveScroll
                className="tag-chip"
                aria-current={filter.tag === t.key ? "true" : undefined}
              >
                {en ? t.en : t.ja}
                {filter.tag === t.key && <span className="sr-only">{en ? " (selected; select again to clear)" : "（選択中。もう一度押すと外します）"}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* 読み上げで件数が伝わるよう、入れ物はいつも置いておき、絞り込んだときだけ中身を入れる。
          読ませるのは件数の文だけ（リンクの名前まで続けて読まれないように。第2期 A20） */}
      <p className="sr-only" aria-live="polite">
        {filtered
          ? en
            ? `${total ?? 0} images for ${filterWords(filter, "en").join(", ")}`
            : `${filterWords(filter, "ja").join("、")}で ${total ?? 0}枚`
          : ""}
      </p>
      <div>
        {/* タグごとのページでは、題と件数を上に出しているので、言葉や文字でさらに絞ったときだけ出す */}
        {filtered && (!tagPage || searching) && (
          <p className="finder__result">
            {filter.q && <span className="finder__term">{en ? `“${filter.q}”` : `「${filter.q}」`}</span>}
            {filter.caption && <span className="finder__term finder__term--display">{CAPTION_GROUPS[filter.caption].label}</span>}
            {filter.tag && <span className="finder__term">{en ? `#${tagLabel(filter.tag, "en")}` : `#${tagLabel(filter.tag, "ja")}`}</span>}
            <span>{en ? `${total ?? 0} images` : `${total ?? 0}枚`}</span>
            {/* タグで絞ったら、その場で「この中からおまかせ」。上のボタンまで戻らなくてよいように */}
            {/* 選ぶのはタグだけで（言葉や文字の絞り込みは使わない）、件数と食い違うので、タグだけで絞っているときに出す */}
            {filter.tag && !filter.q && !filter.caption && (total ?? 0) > 0 && (
              <button type="button" className="linkish finder__random" onClick={copyRandom}>
                {randomLabel}
              </button>
            )}
            <Link href={galleryHref(sort, seed, { q: "", caption: null, tag: null })} preserveScroll className="linkish">
              {en ? "Clear filters" : "絞り込みを外す"}
            </Link>
          </p>
        )}
      </div>

      {list.length === 0 && filtered ? (
        <div className="empty">
          {en ? (
            <p>No matching images yet.{englishHint(filter) ? " Try English words such as cat or dog." : ""}</p>
          ) : (
            <p>合う画像はまだありません。{englishHint(filter) ? "英語の言葉（cat、dog など）でも探してみてください。" : ""}</p>
          )}
          {filter.q && filter.caption && (
            <Link href={galleryHref(sort, seed, { q: filter.q, caption: null, tag: filter.tag })} preserveScroll className="btn btn--line">
              {en ? "Clear the caption filter" : "文字の絞り込みを外す"}
            </Link>
          )}
          {filter.tag && (filter.q || filter.caption) && (
            <Link href={galleryHref(sort, seed, { ...filter, tag: null })} preserveScroll className="btn btn--line">
              {en ? "Clear the tag" : "タグを外す"}
            </Link>
          )}
          {filter.q ? (
            <Link href={localePath(lang, `/create?q=${encodeURIComponent(filter.q)}`)} className="btn btn--ink">
              {en ? `Find “${filter.q}” photos online and make one` : `ネットで「${filter.q}」の写真を探して作る`}
            </Link>
          ) : (
            <Link href={localePath(lang, "/create")} className="btn btn--ink">
              {en ? "Make one from a photo online" : "ネットの写真から作る"}
            </Link>
          )}
        </div>
      ) : list.length === 0 ? (
        <div className="empty">
          <p>{en ? "No images yet." : "まだ1枚もありません。"}</p>
          <Link href={localePath(lang, "/create")} className="btn btn--ink">
            {en ? "Make the first one" : "最初の1枚を作る"}
          </Link>
        </div>
      ) : (
        <>
          {/* 見出しで一覧へ飛べるように（読み上げだけ。第2期 A13） */}
          <h2 className="sr-only">{en ? "Images" : "画像の一覧"}</h2>
          <p id="grid-keys" className="sr-only">
            {en ? "Use the arrow keys to move between images" : "一覧の中は矢印キーで画像を移れます"}
          </p>
          <div
            ref={gridRef}
            onClick={(e) => {
              // 新しいタブで開くとき（Cmd・Ctrl・Shift や中ボタン）は、このタブは移らないので覚えない
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="/p/"], a[href^="/en/p/"]');
              if (a) openedDetail = a.getAttribute("href");
            }}
            className="grid"
            data-busy={busy || undefined}
            aria-busy={busy || undefined}
            // 一覧から詳細へ移ったことを覚えておく（詳細の「← ギャラリー」で、この位置に戻すため）
            onClickCapture={(e) => {
              // 新しいタブで開く押し方（Cmd・Ctrl・中ボタンなど）は、このタブの移動ではないので覚えない
              if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              const a = (e.target as HTMLElement).closest<HTMLAnchorElement>("a.card__more");
              if (a) markFromGallery(new URL(a.href).pathname);
            }}
          >
            {list.map((img, i) => (
              <ImageCard key={img.id} image={img} priority={i < 6} favorited={favoriteSet.has(img.id)} used={usedIds.has(img.id)} />
            ))}
          </div>
        </>
      )}

      {more ? (
        <div className="more">
          {/* 読み込み中も disabled にしない（フォーカスが body に落ちるため） */}
          <button type="button" className="btn btn--line" onClick={() => !loading && loadMore()} aria-disabled={loading || undefined}>
            {loading ? (en ? "Loading…" : "読み込み中…") : en ? "Show more" : "もっと見る"}
          </button>
        </div>
      ) : (
        list.length > 0 &&
        // 最後まで見たことを伝え、次の一手（作る）を置く
        (en ? (
          <p className="list-end">
            That’s all ({total ?? list.length} images). Didn’t find one you like? <Link href="/en/create">Make one from a photo</Link>.
          </p>
        ) : (
          <p className="list-end">
            ここまでです（全{total ?? list.length}枚）。好みの画像がなければ、<Link href="/create">写真から作れます</Link>。
          </p>
        ))
      )}
      <p className="sr-only" aria-live="polite">
        <span key={announce.n}>{announce.text}</span>
      </p>
    </>
  );
}

// 読み上げる絞り込みの中身（「ねこ」、LGTM、#猫）
function filterWords(filter: Filter, lang: Lang): string[] {
  const en = lang === "en";
  return [
    filter.q ? (en ? `“${filter.q}”` : `「${filter.q}」`) : "",
    filter.caption ? CAPTION_GROUPS[filter.caption].label : "",
    filter.tag ? (en ? `tag ${tagLabel(filter.tag, "en")}` : `タグ「${tagLabel(filter.tag, "ja")}」`) : "",
  ].filter(Boolean);
}

// 日本語で探して 0 件のとき、英語で探し直すよう勧めるか。文字の絞り込みが原因のときや、
// すでに英語にも広げて探した言葉（猫など）のときは勧めない
function englishHint(filter: Filter): boolean {
  if (!filter.q || filter.caption || filter.tag) return false;
  const terms = filter.q.split(" ");
  return terms.some((t) => /[^\x00-\x7f]/.test(t)) && !terms.some((t) => Object.hasOwn(JA_WORDS, t));
}

// トップの列（お気に入り・最近コピーした画像）の 1 枚。押すとコピーし、右上の矢印で詳細を開く（第2期 N14）。
// 読み上げの名前と title に、撮った人・投稿した人を入れる（同じ文字の画像が多く、区別できなかった。第2期 H10）。
// 最近の列（again）は、詳細ページで最後に選んだ形式（画像の URL など）でコピーし直す（第2期 H20）
function RowCell({
  image,
  again = false,
  stampKey,
  stamped,
  onCopied,
  onStampDone,
  children,
}: {
  image: RecentImage;
  again?: boolean;
  stampKey: string;
  stamped: { id: string; n: number } | null;
  onCopied: (key: string) => void;
  onStampDone: () => void;
  children?: ReactNode;
}) {
  const lang = useLang();
  const en = lang === "en";
  const by = whoOf(image, lang);
  const named = by ? (en ? `${image.caption} (${by})` : `${image.caption}（${by}）`) : image.caption;
  const on = stamped?.id === stampKey;
  // 最後にコピーした形式（localStorage にだけあるので、開いた後に読む。サーバーの描画とずらさないため）
  const [format, setFormat] = useState<CopyFormat | null>(null);
  useEffect(() => {
    if (again) setFormat(recentFormatOf(image.id));
  }, [again, image.id]);
  const kind = format ? formatLabel(format) : "Markdown";
  async function copy() {
    const f = again ? (recentFormatOf(image.id) ?? undefined) : undefined;
    if (await copyMarkdown(image, { format: f })) onCopied(stampKey);
  }
  return (
    <li className="recent__cell">
      <button
        type="button"
        className="recent__item"
        onClick={copy}
        data-stamping={on || undefined}
        title={by ? `${image.caption} — ${by}` : image.caption}
        aria-label={
          again
            ? en
              ? `Copy the ${kind} for ${named} again`
              : `${named} の ${kind} をもう一度コピー`
            : en
              ? `Copy the Markdown for ${named}`
              : `${named} の Markdown をコピー`
        }
      >
        <img src={thumbOf(image.imageUrl)} alt="" width={160} height={100} loading="lazy" />
        <span className="card__cta recent__cta" aria-hidden="true">
          {format ? (en ? `Copy ${kind}` : `${kind} をコピー`) : en ? "Copy" : "押すとコピー"}
        </span>
        {on && <CopyStamp shot={stamped.n} onDone={onStampDone} />}
      </button>
      {children}
      <Link href={localePath(lang, `/p/${image.id}` as const)} className="recent__detail" aria-label={en ? `Details of ${named}` : `${named} の詳細`}>
        <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
          <path d="M5 11 11 5M6 5h5v5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
    </li>
  );
}
