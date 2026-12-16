import { Link, useRouter } from "@void/react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { copyMarkdown, toast } from "../components/clipboard";
import { CreateSwitch } from "../components/CreateSwitch";
import { errorText } from "../components/errors";
import { langHeaders, localePath, useLang, useT } from "../components/i18n";
import { revealPanel } from "../components/reveal-panel";
import { CAPTIONS, type Caption, subline } from "../src/captions";
import { toCommonsQuery } from "../src/filter";
import type { PhotoResult as SearchResult } from "../src/photos";
import type { PublicImage } from "../src/present";

// Commons は英語のファイル名と説明が多いので、英語の候補を添える（英語のページでは英語だけを出す）
const SUGGESTIONS: { label: string; q: string }[] = [
  { label: "ねこ", q: "cat" },
  { label: "いぬ", q: "dog" },
  { label: "カワウソ", q: "otter" },
  { label: "ペンギン", q: "penguin" },
  { label: "フクロウ", q: "owl" },
  { label: "ロケット", q: "rocket launch" },
  { label: "山", q: "mountain" },
  { label: "花火", q: "fireworks" },
];

export default function Create() {
  const router = useRouter();
  const lang = useLang();
  const en = lang === "en";
  const t = useT();
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [searching, setSearching] = useState(false);
  // 押したキーワードを、結果が来る前から選んだ見た目にする
  const [pending, setPending] = useState<string | null>(null);
  const [failed, setFailed] = useState<{ query: string; page: number; message: string } | null>(null);
  const [selected, setSelected] = useState<SearchResult | null>(null);
  const [caption, setCaption] = useState<Caption>("LGTM");
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<PublicImage | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  // ギャラリーから日本語で来たとき、英語に言い換えて探したことを知らせる（打った言葉が消えたと思われないように）
  const [translated, setTranslated] = useState<{ from: string; to: string } | null>(null);
  // 読み上げで知らせる文（探している・何枚見つかった・できた）。見た目の文とは別に、いつも置いてある入れ物に入れる
  const [said, setSaid] = useState("");
  const resultsRef = useRef<HTMLUListElement>(null);
  const copyRef = useRef<HTMLButtonElement>(null);
  // 「もっと見る」で足した最初の写真へフォーカスを移すための位置
  const firstNew = useRef<number | null>(null);

  // ギャラリーで見つからなかった言葉（/create?q=cat）を引き継いで、そのまま探す。日本語は英語にして Commons に渡す
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("q")?.trim().slice(0, 80);
    const initial = raw ? toCommonsQuery(raw) : "";
    if (initial) {
      setQ(initial);
      search(initial);
      if (raw && initial.toLowerCase() !== raw.toLowerCase()) setTranslated({ from: raw, to: initial });
    }
    // スマホではキーボードが開いて候補のボタンを隠すので、マウスのある画面か、言葉を受け取ったときだけ入力欄へ
    if (initial || window.matchMedia("(hover: hover)").matches) inputRef.current?.focus();
  }, []);

  async function search(nextQuery: string, nextPage = 1) {
    if (!nextQuery.trim()) return;
    setSearching(true);
    if (nextPage === 1) setPending(nextQuery);
    setFailed(null);
    setSaid(nextPage === 1 ? t(`「${nextQuery}」の写真を探しています`, `Searching for photos of “${nextQuery}”`) : t("続きを読み込んでいます", "Loading more"));
    try {
      const res = await fetch(`/api/photos/search?q=${encodeURIComponent(nextQuery)}&page=${nextPage}`, { headers: langHeaders() });
      const data = (await res.json()) as { results?: SearchResult[]; hasMore?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error);
      setQuery(nextQuery);
      setPage(nextPage);
      setHasMore(!!data.hasMore);
      const found = data.results ?? [];
      if (nextPage > 1) firstNew.current = results.length;
      setResults((prev) => (nextPage === 1 ? found : [...prev, ...found]));
      setSaid(
        nextPage === 1
          ? found.length
            ? t(`「${nextQuery}」の写真が ${found.length} 枚見つかりました`, `Found ${found.length} photos of “${nextQuery}”`)
            : t("見つかりませんでした。別の言葉で試してください", "No photos found. Try another word")
          : t(`${found.length} 枚を追加しました`, `Added ${found.length} more`),
      );
      if (nextPage === 1) {
        setSelected(null);
        setCreated(null);
      }
    } catch (err) {
      // 欄の中に理由とやり直しを出す（トーストだけだと、消えたあとに空の欄しか残らない）
      setFailed({ query: nextQuery, page: nextPage, message: errorText(err, t("写真を取得できませんでした", "Couldn’t load photos")) });
      // 失敗の文は下の role="alert" が読むので、こちらは空にする
      setSaid("");
    } finally {
      setSearching(false);
      setPending(null);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    // 指で使う画面では、キーボードを閉じて結果を見せる（入力欄にフォーカスが残ると、キーボードが結果を隠す）
    if (window.matchMedia("(pointer: coarse)").matches) inputRef.current?.blur();
    search(q);
  }

  // 「もっと見る」で足した最初の写真へフォーカスを移す（読み込み中にボタンが消えても、居場所を失わないように）
  useEffect(() => {
    if (firstNew.current === null) return;
    resultsRef.current?.querySelectorAll<HTMLElement>(".picker__item")[firstNew.current]?.focus({ preventScroll: true });
    firstNew.current = null;
  }, [results]);

  async function create() {
    if (!selected || creating) return;
    setCreating(true);
    setSaid(t("作っています", "Making the image"));
    try {
      const res = await fetch("/api/images", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...langHeaders() },
        body: JSON.stringify({ photoId: selected.id, caption }),
      });
      const data = (await res.json()) as { image?: PublicImage; existed?: boolean; error?: string };
      if (!res.ok || !data.image) throw new Error(data.error);
      setCreated(data.image);
      setSaid(t("LGTM 画像ができました。Markdown をコピーできます", "Your LGTM image is ready. You can copy the Markdown"));
      // できた画像のコピーへフォーカスを移す（押したボタンは消えるので、フォーカスが body に落ちないように）
      requestAnimationFrame(() => copyRef.current?.focus({ preventScroll: true }));
      // 先読みしておいたページ（一覧・自分の投稿など）を捨てる。古い一覧を見せないため
      router.flushAll();
      if (data.existed) toast(t("同じ組み合わせの画像がすでにあったので、それを使います", "An image with this photo and caption already existed, so we’re using it"));
    } catch (err) {
      setSaid("");
      toast(errorText(err, t("作れませんでした", "Couldn’t make the image")), "error");
    } finally {
      setCreating(false);
    }
  }

  const sub = subline(caption);

  return (
    <>
      <CreateSwitch current="commons" />
    <div className="studio">
      <section className="studio__browse" aria-labelledby="browse-title">
        <h1 id="browse-title" className="page-title">
          {t("ネットの写真から作る", "Make one from a photo online")}
        </h1>
        <p className="lede">
          {t(
            "誰でも使ってよい写真（Wikimedia Commons の CC0・CC BY・パブリックドメイン）だけを探せます。英語のキーワードのほうがたくさん見つかります。",
            "Search only photos that anyone may use (CC0, CC BY, and public domain works on Wikimedia Commons).",
          )}
        </p>

        <form className="search" onSubmit={onSubmit} role="search">
          <input
            ref={inputRef}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="cat, otter, sunrise …"
            aria-label={t("写真を探す", "Search photos")}
            className="search__input"
          />
          <button type="submit" className="btn btn--ink" disabled={searching || !q.trim()}>
            {t("探す", "Search")}
          </button>
        </form>
        {translated && q === translated.to && (
          <p className="search__note">
            {t(`「${translated.from}」を英語の「${translated.to}」で探しています。`, `Searching for “${translated.to}” (English for “${translated.from}”).`)}
          </p>
        )}
        <div className="chips" aria-label={t("キーワードの例", "Example keywords")}>
          {SUGGESTIONS.map((s) => (
            <button
              key={s.q}
              type="button"
              className="chip"
              aria-pressed={(pending ?? query) === s.q}
              onClick={() => {
                setQ(s.q);
                search(s.q);
              }}
            >
              {en ? (
                s.q
              ) : (
                <>
                  {s.label}
                  <span className="chip__en">{s.q}</span>
                </>
              )}
            </button>
          ))}
        </div>

        {searching && results.length === 0 && (
          <p className="status" aria-hidden="true">
            {t("探しています…", "Searching…")}
          </p>
        )}
        {/* 読み上げの知らせは 1 つにまとめ、入れ物はいつも置いておく（C2・第2期 A5） */}
        <p className="sr-only" role="status">
          {said}
        </p>
        {failed && !searching && (
          <div className="status status--error" role="alert">
            <p>{failed.message}</p>
            <button type="button" className="btn btn--small" onClick={() => search(failed.query, failed.page)}>
              {t("もう一度探す", "Try again")}
            </button>
          </div>
        )}
        {!searching && !failed && query && results.length === 0 && (
          <p className="status" aria-hidden="true">
            {t("見つかりませんでした。別の言葉で試してください。", "No photos found. Try another word.")}
          </p>
        )}

        {results.length > 0 && (
          <ul ref={resultsRef} className="picker" aria-label={t("検索結果", "Results")} aria-busy={searching || undefined}
            data-busy={searching || undefined}
            data-busy-label={pending ? t(`「${pending}」を探しています…`, `Searching for “${pending}”…`) : undefined}
          >
            {results.map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  className="picker__item"
                  aria-pressed={selected?.id === r.id}
                  onClick={() => {
                    setSelected(r);
                    setCreated(null);
                    revealPanel(panelRef.current);
                  }}
                >
                  <img src={r.thumbnail} alt={r.title ?? ""} loading="lazy" decoding="async" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {hasMore && results.length > 0 && (
          <div className="more">
            {/* disabled にするとフォーカスが body に落ちるので、aria-disabled にして押しても何もしない */}
            <button type="button" className="btn btn--line" onClick={() => !searching && search(query, page + 1)} aria-disabled={searching || undefined}>
              {searching ? t("読み込み中…", "Loading…") : t("もっと見る", "Show more")}
            </button>
          </div>
        )}
      </section>

      <aside ref={panelRef} className="studio__panel" aria-label={t("仕上がり", "Result")} tabIndex={-1}>
        <div className="panel">
          {created ? (
            <>
              <img className="panel__result" src={created.imageUrl} width={created.width} height={created.height} alt={created.caption} />
              <div className="panel__actions">
                <button ref={copyRef} type="button" className="btn btn--ink btn--block" onClick={() => copyMarkdown(created)}>
                  {t("Markdown をコピー", "Copy Markdown")}
                </button>
                <Link href={localePath(lang, `/p/${created.id}`)} className="btn btn--line btn--block">
                  {t("詳細とクレジット", "Details and credit")}
                </Link>
              </div>
              <p className="panel__note">{t("ギャラリーにも追加されました。", "It was added to the gallery too.")}</p>
            </>
          ) : (
            <>
              <div className={`preview ${selected ? "" : "preview--empty"}`}>
                {selected ? (
                  <>
                    <img src={selected.thumbnail} alt="" />
                    <div className="preview__text" aria-hidden="true">
                      <span className={`preview__caption preview__caption--${caption.length <= 4 ? "l" : caption.length <= 6 ? "m" : "s"}`}>
                        {caption}
                      </span>
                      {sub && <span className="preview__sub">{sub}</span>}
                    </div>
                  </>
                ) : (
                  <span>{t("写真を選んでください", "Choose a photo")}</span>
                )}
              </div>

              <fieldset className="captions">
                <legend>{t("文字", "Caption")}</legend>
                <div className="segmented">
                  {CAPTIONS.map((c) => (
                    <label key={c} className="segmented__item">
                      <input type="radio" name="caption" value={c} checked={caption === c} onChange={() => setCaption(c)} />
                      <span>{c}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              {selected && (
                <dl className="credit credit--compact">
                  <dt>{t("写真", "Photo")}</dt>
                  <dd title={[selected.title || t("無題", "Untitled"), selected.creator].filter(Boolean).join(" / ")}>
                    {selected.title || t("無題", "Untitled")}
                    {selected.creator && <> / {selected.creator}</>}
                  </dd>
                  <dt>{t("ライセンス", "License")}</dt>
                  <dd>{selected.license}</dd>
                </dl>
              )}

              {/* 作っているあいだも disabled にしない（フォーカスが body に落ちるため）。二度押しは create() が止める */}
              <button type="button" className="btn btn--ink btn--block" disabled={!selected} aria-disabled={creating || undefined} onClick={create}>
                {creating ? t("作っています…", "Making…") : t("この写真で作る", "Make with this photo")}
              </button>
              <p className="panel__note">{t("800×500 の WebP になり、ギャラリーに公開されます。プレビューは目安です。", "It becomes an 800×500 WebP and is added to the gallery. The preview is approximate.")}</p>
            </>
          )}
        </div>
      </aside>
    </div>
    </>
  );
}
