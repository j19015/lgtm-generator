import { images } from "@schema";
import { HTTPException } from "hono/http-exception";
import { defineHandler, defineHead } from "void";
import type { Href } from "void/routes";
import type { InferProps } from "void";
import { count, db, inArray } from "void/db";
import { isFiltered, parseFilter } from "../src/filter";
import { whereFor } from "../src/gallery";
import { orderFor, parseGallerySort, parseSeed } from "../src/order";
import { originOf, present } from "../src/present";
import { EARLY_COPY_SCRIPT } from "../src/early-copy";
import { favoriteIdsFromCookie } from "../src/favorites";
import { recentIdsFromCookie, seenFromCookie } from "../src/recent";
import { type Lang, localePath, splitLocale } from "../src/locale";
import { tagPagePath } from "../src/gallery-sort";
import { MIN_INDEXED_TAG_IMAGES, TAGS, isTag, tagPageTitle } from "../src/tags";
import { SITE_DESCRIPTION, SITE_DESCRIPTION_EN, SITE_NAME, SITE_TITLE, SITE_TITLE_EN, jsonLd, siteUrl } from "../src/site";

export type Props = InferProps<typeof loader>;

const PAGE_SIZE = 24;

// トップ（/）とタグごとのページ（/tags/:tag、pages/tags/[tag].server.ts）で同じものを使う
export const loader = defineHandler(async (c) => {
  // タグごとのページではパスのタグ。トップでは無い
  const pathTag = (c.req.param() as Record<string, string | undefined>).tag;
  if (pathTag !== undefined && !isTag(pathTag)) throw new HTTPException(404, { message: "見つかりません" });
  // 前の書き方（/?tag=cat）は、タグごとのページへ移す。同じ一覧が 2 つの URL に分かれないように（ほかのクエリは引き継ぐ）
  const queryTag = c.req.query("tag");
  if (pathTag === undefined && isTag(queryTag)) {
    const rest = new URL(c.req.url).searchParams;
    rest.delete("tag");
    const qs = rest.toString();
    const to = `${localePath(splitLocale(c.req.path).lang, tagPagePath(queryTag))}${qs ? `?${qs}` : ""}`;
    throw new HTTPException(301, { res: c.redirect(to as Href, 301) });
  }
  const sort = parseGallerySort(c.req.query("sort"));
  // シャッフルのときだけ種を使う。「もっと見る」でも同じ並びを続けるため画面に渡す
  const seed = sort === "random" ? parseSeed(c.req.query("seed")) : null;
  const filter = parseFilter(c.req.query("q"), c.req.query("caption"), pathTag);
  const where = whereFor(filter);
  // 最近コピーした画像（Cookie の ID）。サーバーで描いておけば、開いた後に一覧が差し込まれて画面が動くことがない。
  // 主キーで引くので、読む行は ID の数（12 行）まで。消えた・非公開の画像は出さない
  const recentIds = recentIdsFromCookie(c.req.header("Cookie"));
  // お気に入り（Cookie の ID、60 件まで）も同じ作り。最近の分とまとめて 1 回で引く（読む行は合わせて 72 行まで）
  const favoriteIds = favoriteIdsFromCookie(c.req.header("Cookie"));
  const savedIds = [...new Set([...favoriteIds, ...recentIds])];
  // 3 つの読み取りは互いに関係しないので同時に投げる（D1 への往復は 1 回ずつ数十 ms かかる）
  const [rows, total, savedRows] = await Promise.all([
    db
      .select()
      .from(images)
      .where(where)
      .orderBy(...orderFor(sort, seed ?? 1))
      .limit(PAGE_SIZE + 1),
    // 絞り込んだときだけ件数を出す（「12枚」）。絞り込まないときは数えない
    isFiltered(filter)
      ? db
          .select({ n: count() })
          .from(images)
          .where(where)
          .get()
          .then((r) => r?.n ?? 0)
      : Promise.resolve(null),
    savedIds.length ? db.select().from(images).where(inArray(images.id, savedIds)) : Promise.resolve([]),
  ]);
  const origin = originOf(c.req.url);
  const savedById = new Map(savedRows.filter((r) => r.status === "published").map((r) => [r.id, r]));
  // 消えた・見送られた画像のお気に入りは、画面がブラウザから消す（60 枚の枠を使い続け、列にも出ないので外せないため）。
  // 確認待ち・一時的に隠したものは、戻ることがあるので残す
  const gone = new Set(savedRows.filter((r) => r.status === "deleted" || r.status === "rejected").map((r) => r.id));
  const found = new Set(savedRows.map((r) => r.id));
  const pick = (ids: string[]) =>
    ids.flatMap((id) => {
      const r = savedById.get(id);
      return r ? [present(r, origin)] : [];
    });
  return {
    favorites: pick(favoriteIds),
    goneFavorites: favoriteIds.filter((id) => !found.has(id) || gone.has(id)),
    recent: pick(recentIds),
    // トップでコピーしたことがあるか。説明を畳むかを決める（第2期 N5・H21）
    seen: seenFromCookie(c.req.header("Cookie")),
    sort,
    seed,
    filter,
    total,
    images: rows.slice(0, PAGE_SIZE).map((r) => present(r, origin)),
    hasMore: rows.length > PAGE_SIZE,
    // タグごとのページか。題と説明をそのタグのものにする
    tagPage: pathTag ?? null,
  };
});

// 英語版（/en、pages/en/index.server.ts）も同じ形で、文言だけを替える
export const head = defineHead((c) => galleryHead(c, "ja"));

export function galleryHead(c: { req: { url: string; query: (name: string) => string | undefined } }, lang: Lang) {
  const base = siteUrl(new URL(c.req.url).origin);
  const home = lang === "en" ? `${base}/en` : `${base}/`;
  const title = lang === "en" ? SITE_TITLE_EN : SITE_TITLE;
  const description = lang === "en" ? SITE_DESCRIPTION_EN : SITE_DESCRIPTION;
  // 絞り込んだ一覧は題も説明も同じなので、検索結果に出さない（タグはタグごとのページへ移すので見ない）
  const filtered = isFiltered(parseFilter(c.req.query("q"), c.req.query("caption")));
  return {
    // ホームはサイト名を含めた題にするので、末尾の「— lgtmkit」を付けない
    title,
    titleTemplate: "",
    meta: [
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      ...(filtered ? [{ name: "robots", content: "noindex, follow" }] : []),
    ],
    script: [
      { innerHTML: EARLY_COPY_SCRIPT },
      // サイト名は Google がホストごとに読むので、WebSite は日本語のトップ（/）にだけ出す
      ...(lang === "en"
        ? []
        : [
            jsonLd({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: SITE_NAME,
              alternateName: title,
              url: home,
              description,
              inLanguage: lang,
            }),
          ]),
      jsonLd({
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: title,
        url: home,
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires JavaScript",
        offers: { "@type": "Offer", price: "0", priceCurrency: "JPY" },
        inLanguage: lang,
      }),
    ],
  };
}

// タグごとのページ（/tags/cat・/en/tags/cat）の head。「猫 LGTM 画像」などの検索の入り口にする。
// 言葉・文字で絞った形やシャッフル、枚数の少ないタグは検索に出さない（canonical はクエリを外した /tags/cat）
export function tagHead(c: { req: { url: string; query: (name: string) => string | undefined } }, props: Pick<Props, "tagPage" | "total" | "filter" | "sort">, lang: Lang) {
  const tag = props.tagPage;
  if (!tag) return galleryHead(c, lang);
  const base = siteUrl(new URL(c.req.url).origin);
  const n = props.total ?? 0;
  const title = tagPageTitle(tag, lang);
  const t = TAGS.find((x) => x.key === tag)!;
  // 言葉や文字でさらに絞ったときの件数はタグの枚数ではないので、説明に入れない（そのページは検索に出さない）
  const narrowed = props.filter.q !== "" || props.filter.caption !== null;
  const description =
    lang === "en"
      ? `${narrowed ? "" : `${n} `}${t.aboutEn.toLowerCase()} LGTM ${n === 1 && !narrowed ? "image" : "images"}. Click one to copy Markdown you can paste into a GitHub pull request review. Free, no sign-up.`
      : `${t.aboutJa}の写真に「LGTM」の文字を載せた画像${narrowed ? "です" : `が ${n} 枚`}。押すと GitHub の PR のレビューに貼れる Markdown をコピーできます。無料・登録なし。`;
  const thin = !narrowed && n < MIN_INDEXED_TAG_IMAGES;
  const home = lang === "en" ? `${base}/en` : `${base}/`;
  const url = `${base}${localePath(lang, tagPagePath(tag))}`;
  return {
    title,
    meta: [
      { name: "description", content: description },
      { property: "og:title", content: `${title} — ${SITE_NAME}` },
      { property: "og:description", content: description },
      ...(thin || narrowed || props.sort === "random" ? [{ name: "robots", content: "noindex, follow" }] : []),
    ],
    script: [
      { innerHTML: EARLY_COPY_SCRIPT },
      jsonLd({
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: title,
        url,
        description,
        inLanguage: lang,
        isPartOf: { "@type": "WebSite", name: SITE_NAME, url: `${base}/` },
      }),
      jsonLd({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: home },
          { "@type": "ListItem", position: 2, name: lang === "en" ? t.en : t.ja, item: url },
        ],
      }),
    ],
  };
}
