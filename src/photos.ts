// 写真の取得元: Wikimedia Commons（https://commons.wikimedia.org/w/api.php）。登録不要。
//
// 加工した画像を公開するので、改変と再配布が許されたライセンスだけを使う。
// - CC0 / パブリックドメイン: 表示義務なし
// - CC BY（2.0〜4.0）: 作者・作品名・ライセンスの表示が必要（詳細ページに出す）
// BY-SA は加工後の画像にも同じライセンスを付ける必要があり、ND は改変できないので使わない。
// 肖像権・商標などの注意書き（Restrictions）が付いた写真も使わない。
//
// 2026-12-14: 最初は Openverse を使ったが、Workers からの通信は登録キーがあっても 429（error 1015）になった。

import { unsuitableTopic } from "./photo-topics";

const API = "https://commons.wikimedia.org/w/api.php";
// Wikimedia の User-Agent の決まりに沿って、連絡先（リポジトリ）を入れる
const UA = "lgtm-generator/1.0 (https://github.com/j19015/lgtmkit)";

export type PhotoResult = {
  id: string;
  title: string | null;
  creator: string | null;
  thumbnail: string;
  width: number | null;
  height: number | null;
  license: string;
  sourceUrl: string | null;
};

export type Photo = PhotoResult & {
  // Commons のカテゴリ名（隠しカテゴリを除く。"Category:" は外した形）。題材の判定（src/photo-topics.ts）に使う
  categories: string[];
  creatorUrl: string | null;
  licenseUrl: string | null;
  // 文字を載せるために取りに行く画像（幅 1600px の縮小版。元が小さければ元画像）
  downloadUrl: string;
};

type Meta = Record<string, { value?: string } | undefined>;
type ImageInfo = {
  url: string;
  descriptionurl: string;
  thumburl?: string;
  width: number;
  height: number;
  mime: string;
  extmetadata?: Meta;
};
// categoriesCut: カテゴリが上限（cllimit）で切れて、全部は届いていないページ（query() が付ける）
type Page = { pageid: number; title: string; index?: number; imageinfo?: ImageInfo[]; categories?: { title: string }[]; categoriesCut?: boolean };

export function isPhotoId(v: unknown): v is string {
  return typeof v === "string" && /^[1-9][0-9]{0,11}$/.test(v);
}

// ライセンスを判定する。使えないものは null
export function classifyLicense(meta: Meta | undefined): { label: string; url: string | null } | null {
  if (!meta) return null;
  if (stripHtml(meta.Restrictions?.value)) return null;
  const code = (meta.License?.value ?? "").toLowerCase().trim();
  const short = stripHtml(meta.LicenseShortName?.value) ?? "";
  const url = meta.LicenseUrl?.value ?? null;
  if (code === "cc0") return { label: "CC0 1.0", url: url ?? "https://creativecommons.org/publicdomain/zero/1.0/" };
  if (code === "pd" || code.startsWith("pd-") || /^public domain$/i.test(short)) return { label: "Public domain", url };
  const by = code.match(/^cc-by-(\d\.\d)$/);
  if (by) return { label: `CC BY ${by[1]}`, url: url ?? `https://creativecommons.org/licenses/by/${by[1]}/` };
  return null;
}

function stripHtml(s: string | undefined): string | null {
  if (!s) return null;
  const text = s
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text || null;
}

// Artist は HTML。最初のリンク先を作者の URL として使う
function artistUrl(html: string | undefined): string | null {
  const m = html?.match(/href="([^"]+)"/);
  if (!m) return null;
  const href = m[1].startsWith("//") ? `https:${m[1]}` : m[1];
  return href.startsWith("https://") ? href : null;
}

function toPhoto(p: Page): Photo | null {
  const info = p.imageinfo?.[0];
  if (!info || !/^image\/(jpeg|png|webp)$/.test(info.mime)) return null;
  const license = classifyLicense(info.extmetadata);
  if (!license) return null;
  const meta = info.extmetadata ?? {};
  const title = stripHtml(meta.ObjectName?.value) ?? p.title.replace(/^File:/, "").replace(/\.[a-z]+$/i, "");
  // カテゴリが全部届いていない写真は、題材を確かめきれないので使わない
  if (p.categoriesCut) return null;
  const categories = (p.categories ?? []).map((c) => c.title.replace(/^Category:/, ""));
  // LGTM に向かない題材（奴隷・戦争・死骸など）は、作品名・ファイル名・カテゴリで外す
  const topic = unsuitableTopic([title, p.title, ...categories]);
  if (topic) {
    console.log(`[photos] skipped ${p.pageid} (${topic})`);
    return null;
  }
  return {
    id: String(p.pageid),
    title,
    creator: stripHtml(meta.Artist?.value)?.slice(0, 200) ?? null,
    creatorUrl: artistUrl(meta.Artist?.value),
    thumbnail: info.thumburl ?? info.url,
    width: info.width,
    height: info.height,
    license: license.label,
    licenseUrl: license.url,
    sourceUrl: info.descriptionurl,
    downloadUrl: info.width > 1600 && info.thumburl ? info.thumburl : info.url,
    categories,
  };
}

async function query(params: Record<string, string>, opts: { cache?: boolean } = {}): Promise<Page[]> {
  const cache = opts.cache ?? true;
  const qs = new URLSearchParams({ action: "query", format: "json", formatversion: "2", origin: "*", ...params });
  let data = await request(qs, cache);
  // Commons は「検索が混んでいる」などのエラーも HTTP 200 で返し、それが 1 時間キャッシュされる。
  // エラーのときは、キャッシュを通さずに 1 回だけ取り直す
  if (data.error && cache) {
    qs.set("requestid", String(Date.now()));
    data = await request(qs, false);
  }
  if (data.error) throw new Error(`Commons API error: ${data.error.code ?? ""} ${data.error.info ?? ""}`.trim());
  const pages = data.query?.pages ?? [];
  // カテゴリは全ファイル分で 500 件までで、ページ ID の順に入る。切れたときは continue.clcontinue が「<ページ ID>|<カテゴリ>」になり、
  // そのページは途中まで、それより大きい ID のページは 1 件も届いていない
  const cut = Number.parseInt(data.continue?.clcontinue?.split("|")[0] ?? "", 10);
  if (Number.isSafeInteger(cut)) for (const p of pages) if (p.pageid >= cut) p.categoriesCut = true;
  return pages;
}

type ApiResponse = { query?: { pages?: Page[] }; continue?: { clcontinue?: string }; error?: { code?: string; info?: string } };

async function request(qs: URLSearchParams, cache: boolean): Promise<ApiResponse> {
  const res = await fetch(`${API}?${qs}`, {
    headers: { "User-Agent": UA, "Api-User-Agent": UA },
    ...(cache ? { cf: { cacheTtl: 3600, cacheEverything: true } } : {}),
  } as RequestInit);
  if (!res.ok) throw new Error(`Commons API failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
  return (await res.json()) as ApiResponse;
}

// カテゴリも同じ問い合わせで取る（題材の判定に使う。問い合わせの回数は増えない）。
// cllimit は 1 回の応答の全ファイル分の上限（500）。50 枚でふつうは収まる。収まらなかった分のファイルは使わない（query() の categoriesCut）
const IMAGEINFO = {
  prop: "imageinfo|categories",
  clshow: "!hidden",
  cllimit: "max",
  iiprop: "url|size|mime|extmetadata",
  iiextmetadatafilter: "License|LicenseShortName|LicenseUrl|Artist|ObjectName|Restrictions",
};

const PAGE_SIZE = 50;

export async function searchPhotos(
  q: string,
  page = 1,
  opts: { qualityOnly?: boolean } = {},
): Promise<{ results: PhotoResult[]; hasMore: boolean }> {
  // qualityOnly: Commons の「Quality images」に選ばれた写真だけにする（自動で集めるとき用）。
  // ふつうの検索は関係の薄い写真（otter で飛行機など）も混ざるため
  const quality = opts.qualityOnly ? ' hastemplate:"QualityImage"' : "";
  const pages = await query({
    generator: "search",
    // 写真（ビットマップ）だけ。BY-SA の多くはここで外れ、残りは下で判定する
    gsrsearch: `${q} filetype:bitmap -hastemplate:"Cc-by-sa-4.0" -hastemplate:"Cc-by-sa-3.0"${quality}`,
    gsrnamespace: "6",
    gsrlimit: String(PAGE_SIZE),
    gsroffset: String((page - 1) * PAGE_SIZE),
    iiurlwidth: "480",
    ...IMAGEINFO,
  });
  const results = pages
    .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
    .map(toPhoto)
    .filter((p): p is Photo => !!p && (p.width ?? 0) >= 640 && (p.height ?? 0) >= 400)
    .map(({ creatorUrl: _c, licenseUrl: _l, downloadUrl: _d, categories: _g, ...rest }) => rest);
  return { results, hasMore: pages.length >= PAGE_SIZE && page < 10 };
}

/**
 * Commons のカテゴリから写真を取る（自動で集めるとき用）。
 * 全文検索（searchPhotos）は Commons が混んでいると「Search is currently too busy」で失敗しやすく、
 * cron の検索は 8 割ほど失敗していた。カテゴリの一覧はデータベースを引くだけなので安定している。
 *
 * カテゴリの並び（ふつうはファイル名の順）で、from から始まる limit 件を見る。from を毎回変えると、
 * 同じカテゴリでも別の写真が出る。from は毎回ちがうのでキャッシュは使わない。
 * ライセンスと大きさの判定は searchPhotos と同じ。
 */
export async function categoryPhotos(category: string, from: string, limit = PAGE_SIZE): Promise<PhotoResult[]> {
  const pages = await query({
    generator: "categorymembers",
    gcmtitle: category,
    gcmtype: "file",
    gcmlimit: String(limit),
    gcmstartsortkeyprefix: from,
    iiurlwidth: "480",
    ...IMAGEINFO,
  }, { cache: false });
  return pages
    .map(toPhoto)
    .filter((p): p is Photo => !!p && (p.width ?? 0) >= 640 && (p.height ?? 0) >= 400)
    .map(({ creatorUrl: _c, licenseUrl: _l, downloadUrl: _d, categories: _g, ...rest }) => rest);
}

export async function getPhoto(id: string): Promise<Photo | null> {
  if (!isPhotoId(id)) return null;
  const pages = await query({ pageids: id, iiurlwidth: "1600", ...IMAGEINFO });
  const p = pages[0];
  if (!p || (p as { missing?: boolean }).missing) return null;
  return toPhoto(p);
}

/**
 * 写真ごとの Commons のカテゴリ名（"Category:" を外した形）。タグを後から決めるとき用（src/image-tags.ts）。
 * 隠しカテゴリ（ライセンス・撮影機材・保守用など）は外す。1 回に 10 枚まで（カテゴリは全ファイル分で 500 件までなので、少なめに）。
 * カテゴリが上限で切れた写真は、届いた分だけを返す（タグは安全の判定ではないので、足りない分は管理者が直す。
 * 次の回に回すと、同じ写真が毎回先頭に来て後ろが進まなくなる）。Commons から消えた写真は入れない
 */
export async function photoCategories(ids: readonly string[]): Promise<Map<string, string[]>> {
  const valid = ids.filter(isPhotoId).slice(0, 10);
  const out = new Map<string, string[]>();
  if (valid.length === 0) return out;
  const pages = (await query({ pageids: valid.join("|"), prop: "categories", clshow: "!hidden", cllimit: "max" })) as (Page & { missing?: boolean })[];
  for (const p of pages) {
    if (p.missing) continue;
    out.set(String(p.pageid), (p.categories ?? []).map((c) => c.title.replace(/^Category:/, "")));
  }
  return out;
}
