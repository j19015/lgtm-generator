import { Link, useRouter } from "@void/react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { copyMarkdown, toast } from "../components/clipboard";
import { CreateSwitch } from "../components/CreateSwitch";
import { revealPanel } from "../components/reveal-panel";
import { CAPTIONS, type Caption, subline } from "../src/captions";
import { toCommonsQuery } from "../src/filter";
import type { PhotoResult as SearchResult } from "../src/photos";
import type { PublicImage } from "../src/present";

// Commons は英語のファイル名と説明が多いので、英語の候補を添える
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
    try {
      const res = await fetch(`/api/photos/search?q=${encodeURIComponent(nextQuery)}&page=${nextPage}`);
      const data = (await res.json()) as { results?: SearchResult[]; hasMore?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error);
      setQuery(nextQuery);
      setPage(nextPage);
      setHasMore(!!data.hasMore);
      setResults((prev) => (nextPage === 1 ? data.results ?? [] : [...prev, ...(data.results ?? [])]));
      if (nextPage === 1) {
        setSelected(null);
        setCreated(null);
      }
    } catch (err) {
      // 欄の中に理由とやり直しを出す（トーストだけだと、消えたあとに空の欄しか残らない）
      setFailed({ query: nextQuery, page: nextPage, message: err instanceof Error && err.message ? err.message : "写真を取得できませんでした" });
    } finally {
      setSearching(false);
      setPending(null);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    search(q);
  }

  async function create() {
    if (!selected) return;
    setCreating(true);
    try {
      const res = await fetch("/api/images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photoId: selected.id, caption }),
      });
      const data = (await res.json()) as { image?: PublicImage; existed?: boolean; error?: string };
      if (!res.ok || !data.image) throw new Error(data.error);
      setCreated(data.image);
      // 先読みしておいたページ（一覧・自分の投稿など）を捨てる。古い一覧を見せないため
      router.flushAll();
      if (data.existed) toast("同じ組み合わせの画像がすでにあったので、それを使います");
    } catch (err) {
      toast(err instanceof Error && err.message ? err.message : "作れませんでした", "error");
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
          ネットの写真から作る
        </h1>
        <p className="lede">
          誰でも使ってよい写真（Wikimedia Commons の CC0・CC BY・パブリックドメイン）だけを探せます。英語のキーワードのほうがたくさん見つかります。
        </p>

        <form className="search" onSubmit={onSubmit} role="search">
          <input
            ref={inputRef}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="cat, otter, sunrise …"
            aria-label="写真を探す"
            className="search__input"
          />
          <button type="submit" className="btn btn--ink" disabled={searching || !q.trim()}>
            探す
          </button>
        </form>
        {translated && q === translated.to && (
          <p className="search__note">
            「{translated.from}」を英語の「{translated.to}」で探しています。
          </p>
        )}
        <div className="chips" aria-label="キーワードの例">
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
              {s.label}
              <span className="chip__en">{s.q}</span>
            </button>
          ))}
        </div>

        {searching && results.length === 0 && <p className="status">探しています…</p>}
        {/* C2: 読み込み中だと読み上げでも分かるように、入れ物はいつも置いておく */}
        <p className="sr-only" role="status">
          {pending && results.length > 0 ? `「${pending}」を探しています` : ""}
        </p>
        {failed && !searching && (
          <div className="status status--error" role="alert">
            <p>{failed.message}</p>
            <button type="button" className="btn btn--small" onClick={() => search(failed.query, failed.page)}>
              もう一度探す
            </button>
          </div>
        )}
        {!searching && !failed && query && results.length === 0 && <p className="status">見つかりませんでした。別の言葉で試してください。</p>}

        {results.length > 0 && (
          <ul className="picker" aria-label="検索結果" aria-busy={searching || undefined}
            data-busy={searching || undefined}
            data-busy-label={pending ? `「${pending}」を探しています…` : undefined}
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
            <button type="button" className="btn btn--line" onClick={() => search(query, page + 1)} disabled={searching}>
              {searching ? "読み込み中…" : "もっと見る"}
            </button>
          </div>
        )}
      </section>

      <aside ref={panelRef} className="studio__panel" aria-label="仕上がり" tabIndex={-1}>
        <div className="panel">
          {created ? (
            <>
              <img className="panel__result" src={created.imageUrl} width={created.width} height={created.height} alt={created.caption} />
              <div className="panel__actions">
                <button type="button" className="btn btn--ink btn--block" onClick={() => copyMarkdown(created)}>
                  Markdown をコピー
                </button>
                <Link href={`/p/${created.id}`} className="btn btn--line btn--block">
                  詳細とクレジット
                </Link>
              </div>
              <p className="panel__note">ギャラリーにも追加されました。</p>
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
                  <span>写真を選んでください</span>
                )}
              </div>

              <fieldset className="captions">
                <legend>文字</legend>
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
                  <dt>写真</dt>
                  <dd>
                    {selected.title || "無題"}
                    {selected.creator && <> / {selected.creator}</>}
                  </dd>
                  <dt>ライセンス</dt>
                  <dd>{selected.license}</dd>
                </dl>
              )}

              <button type="button" className="btn btn--ink btn--block" disabled={!selected || creating} onClick={create}>
                {creating ? "作っています…" : "この写真で作る"}
              </button>
              <p className="panel__note">800×500 の WebP になります。プレビューは目安です。</p>
            </>
          )}
        </div>
      </aside>
    </div>
    </>
  );
}
