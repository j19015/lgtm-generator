import { images } from "@schema";
import { HTTPException } from "hono/http-exception";
import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { and, db, eq, inArray, ne } from "void/db";
import { orderFor } from "../../src/order";
import { isImageId } from "../../src/ids";
import { sampleBySeed } from "../../src/sample";
import { linkShareable, originOf, present } from "../../src/present";
import { SITE_NAME, jsonLd, siteUrl } from "../../src/site";
import { recentIdsFromCookie } from "../../src/recent";
import { favoriteIdsFromCookie } from "../../src/favorites";
import type { Lang } from "../../src/locale";

export type Props = InferProps<typeof loader>;

// src/photos.ts の classifyLicense が付けるライセンス名から、ライセンスの URL を決める
function licenseUrlOf(label: string | null): string | null {
  if (!label) return null;
  if (label === "CC0 1.0") return "https://creativecommons.org/publicdomain/zero/1.0/";
  if (label === "Public domain") return "https://creativecommons.org/publicdomain/mark/1.0/";
  const by = label.match(/^CC BY (\d\.\d)$/);
  return by ? `https://creativecommons.org/licenses/by/${by[1]}/` : null;
}

export const loader = defineHandler(async (c) => {
  const id = c.req.param("id");
  if (!isImageId(id)) throw new HTTPException(404, { message: "見つかりません" });
  // 続けて選べるよう、ほかの画像を6枚。並びは画像ごとに決まった順（シャッフルと同じ仕組み）にして、開くたびに変わらないようにする
  // 全行を並べると画像の枚数だけ D1 を読むので、まず種から決めた数行だけを読む（src/sample.ts）。足りないときだけ並べる
  // 本体と「ほかの画像」の下読みは同時に投げる（D1 への往復を 1 回分減らす）。
  // 全行を並べる予備の読み方は、画像があると分かってからだけ使う（存在しない ID で重い読み取りをさせない）
  const sampled = sampleBySeed(seedOf(id), 6, id).catch(() => null);
  const row = await db
    .select()
    .from(images)
    .where(and(eq(images.id, id), inArray(images.status, ["published", "unlisted", "pending"])))
    .get();
  // 確認待ちは、限定公開のもの（src/present.ts の linkShareable）だけ。PR に貼られた画像から来た人が、報告できるように開く
  if (!row || !linkShareable(row)) throw new HTTPException(404, { message: "見つかりません" });
  const unreviewed = row.status !== "published";
  const others =
    (await sampled) ??
    (await db
      .select()
      .from(images)
      .where(and(eq(images.status, "published"), ne(images.id, id)))
      .orderBy(...orderFor("random", seedOf(id)))
      .limit(6));
  const origin = originOf(c.req.url);
  // 初めて来た人か（このブラウザでコピーもお気に入りもしたことがない）。PR に貼られた画像を押して来た人に、
  // ここが何のサイトで、次にどう使えるかを先に見せる（ペルソナ検証の B7、docs/devlog/2026-12-15/activation-personas.md）
  const cookie = c.req.header("Cookie");
  const newcomer = recentIdsFromCookie(cookie).length === 0 && favoriteIdsFromCookie(cookie).length === 0;
  // 画面（[id].tsx）でも同じ判定を Cookie で見直す。先読みしたデータが古いことがあるため
  // お気に入りの ☆ を、開いた時点の状態で描く（開いた後に塗り直すと ☆ がちらつく。第2期 H17）
  const favoriteIds = favoriteIdsFromCookie(cookie);
  return {
    image: present(row, origin),
    unreviewed,
    // 確認は済んだが、投稿者がギャラリーに出さないことを選んだ画像（第2期 U5）
    unlisted: row.status === "unlisted",
    newcomer,
    favorited: favoriteIds.includes(id),
    others: others.map((r) => present(r, origin)),
    otherFavorites: others.filter((r) => favoriteIds.includes(r.id)).map((r) => r.id),
  };
});

// 画像 ID から 1〜2^31-2 の種を作る
function seedOf(id: string): number {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 2147483646;
  return h + 1;
}

// 英語版（/en/p/:id、pages/en/p/[id].server.ts）も同じ形で、文言だけを替える
export const head = defineHead<Props>((c, props) => detailHead(c, props, "ja"));

export function detailHead(c: { req: { url: string } }, { image, unreviewed }: Pick<Props, "image" | "unreviewed">, lang: Lang) {
  const en = lang === "en";
  // 確認前の画像は検索エンジンにも SNS のプレビューにも出さない
  if (unreviewed) {
    return { title: image.caption, titleTemplate: "%s — lgtmkit", meta: [{ name: "robots", content: "noindex, nofollow" }] };
  }
  const base = siteUrl(new URL(c.req.url).origin);
  const pageUrl = `${base}${en ? "/en" : ""}/p/${image.id}`;
  const imageUrl = `${base}/i/${image.id}.webp`;
  const credit = image.credit;
  const by = en
    ? credit?.creator
      ? `Photo: ${credit.creator} (${credit.license ?? "license unknown"})`
      : image.uploader?.name
        ? `Uploaded by ${image.uploader.name}`
        : ""
    : credit?.creator
      ? `写真: ${credit.creator}（${credit.license ?? "ライセンス不明"}）`
      : image.uploader?.name
        ? `投稿: ${image.uploader.name}`
        : "";
  const description = en
    ? `An LGTM image captioned “${image.caption}”. Copy the Markdown in one click and paste it into a GitHub pull request review.${by ? ` ${by}` : ""}`
    : `「${image.caption}」の LGTM 画像。押すだけで Markdown をコピーして、GitHub の PR レビューに貼れます。${by ? ` ${by}` : ""}`;
  const photoBy = en ? "Photo by" : "写真:";
  const title = `${image.caption}${credit?.creator ? ` — ${photoBy} ${credit.creator}` : image.uploader?.name ? ` — ${image.uploader.name}` : ""}`;

  // Google 画像検索のライセンス表示に使われる ImageObject。
  // ライセンスは Commons から取り直した値（DB）だけを使う。投稿画像は利用規約を指す
  const imageObject: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "ImageObject",
    name: en ? `LGTM image “${image.caption}”` : `LGTM 画像「${image.caption}」`,
    description,
    contentUrl: imageUrl,
    url: pageUrl,
    width: image.width,
    height: image.height,
    encodingFormat: "image/webp",
    uploadDate: image.createdAt,
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: en ? `${base}/en` : `${base}/` },
  };
  // Search Console は license・acquireLicensePage・copyrightNotice の3つを求めるので、どの画像でも3つを出す
  const termsUrl = `${base}/terms`;
  if (credit) {
    if (credit.creator) imageObject.creator = { "@type": "Person", name: credit.creator, ...(credit.creatorUrl ? { url: credit.creatorUrl } : {}) };
    if (credit.creator) imageObject.creditText = credit.creator;
    // Commons の LicenseUrl は http のことが多く、画面に出す値（src/present.ts）では null になる。そのときはライセンス名から決まった URL を使う
    imageObject.license = credit.licenseUrl ?? licenseUrlOf(credit.license) ?? credit.sourceUrl ?? `${termsUrl}#use`;
    imageObject.acquireLicensePage = credit.sourceUrl || pageUrl;
    // 作者が分からない写真は、作者名を作らずにライセンスと出どころだけを書く
    const license = credit.license ?? "";
    imageObject.copyrightNotice = credit.creator ? `${credit.creator} / ${license}`.trim() : `${license} (Wikimedia Commons)`.trim();
    if (credit.sourceUrl) imageObject.isBasedOn = credit.sourceUrl;
  } else {
    // 投稿画像の使ってよい範囲は利用規約の「画像を使う」に書いてある。権利は投稿者に残る（利用規約の「投稿する」）
    imageObject.license = `${termsUrl}#use`;
    imageObject.acquireLicensePage = termsUrl;
    if (image.uploader?.name) {
      imageObject.creator = { "@type": "Person", name: image.uploader.name };
      imageObject.creditText = image.uploader.name;
      imageObject.copyrightNotice = `© ${image.uploader.name}`;
    }
  }

  return {
    title,
    titleTemplate: "%s — lgtmkit",
    meta: [
      { name: "description", content: description },
      { property: "og:type", content: "article" },
      { property: "og:title", content: `${image.caption} — lgtmkit` },
      { property: "og:description", content: description },
      // 一覧と同じ LGTM 画像そのものをプレビューに使う（800×500 の WebP）
      { property: "og:image", content: imageUrl },
      { property: "og:image:type", content: "image/webp" },
      { property: "og:image:width", content: String(image.width) },
      { property: "og:image:height", content: String(image.height) },
      { property: "og:image:alt", content: image.caption },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    script: [
      jsonLd(imageObject),
      jsonLd({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: en ? "Gallery" : "ギャラリー", item: en ? `${base}/en` : `${base}/` },
          { "@type": "ListItem", position: 2, name: image.caption, item: pageUrl },
        ],
      }),
    ],
  };
}
