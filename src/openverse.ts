// Openverse（WordPress 財団の CC ライセンス画像検索 API）との通信。
// https://api.openverse.org/v1/ — キーなしで使える（匿名は回数制限あり）。
//
// 加工した画像を公開するので、改変と再配布が許されたライセンスだけを使う。
// - cc0 / pdm: 表示義務なし
// - by: 作者・タイトル・ライセンスの表示が必要（詳細ページに出す）
// BY-SA は加工後の画像にも同じライセンスを付ける必要があり、ND は改変不可なので使わない。
import { env } from "void/env";

export const ALLOWED_LICENSES = ["cc0", "pdm", "by"] as const;

const API = "https://api.openverse.org/v1";
const UA = "lgtm-generator/1.0 (+https://github.com/j19015/lgtm-generator)";

export type OpenverseImage = {
  id: string;
  title: string | null;
  creator: string | null;
  creator_url: string | null;
  url: string;
  thumbnail: string | null;
  foreign_landing_url: string | null;
  license: string;
  license_version: string | null;
  license_url: string | null;
  provider: string | null;
  width: number | null;
  height: number | null;
  mature?: boolean;
};

export type SearchResult = {
  id: string;
  title: string | null;
  creator: string | null;
  thumbnail: string;
  width: number | null;
  height: number | null;
  license: string;
  licenseVersion: string | null;
  sourceUrl: string | null;
};

export function isAllowedLicense(license: string | null | undefined): boolean {
  return !!license && (ALLOWED_LICENSES as readonly string[]).includes(license.toLowerCase());
}

export function isOpenverseId(id: unknown): id is string {
  return typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id);
}

// 匿名で呼ぶと、Workers の送信元 IP を共有する他の利用者と枠を分け合うことになり、すぐ 429 になる。
// 登録したクライアント（OPENVERSE_CLIENT_ID / SECRET）があれば、そのトークンで呼ぶ。
let cachedToken: { value: string; expiresAt: number } | null = null;

async function accessToken(): Promise<string | null> {
  const id = env.OPENVERSE_CLIENT_ID;
  const secret = env.OPENVERSE_CLIENT_SECRET;
  if (!id || !secret) return null;
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.value;
  const res = await fetch(`${API}/auth_tokens/token/`, {
    method: "POST",
    headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret }),
  });
  if (!res.ok) {
    console.error(`[openverse] token request failed: ${res.status} ${(await res.text()).slice(0, 200)}`);
    return null;
  }
  const data = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = { value: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 };
  return cachedToken.value;
}

async function ovFetch(path: string): Promise<Response> {
  const token = await accessToken();
  return fetch(`${API}${path}`, {
    headers: {
      "User-Agent": UA,
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    // 同じ検索は1時間、Cloudflare のキャッシュから返す（匿名の回数制限に当たりにくくする）
    cf: { cacheTtl: 3600, cacheEverything: true },
  } as RequestInit);
}

export async function searchOpenverse(q: string, page = 1): Promise<{ results: SearchResult[]; hasMore: boolean }> {
  const params = new URLSearchParams({
    q,
    page: String(page),
    page_size: "24",
    license: ALLOWED_LICENSES.join(","),
    category: "photograph",
    mature: "false",
    // 小さすぎる画像は文字を載せると荒れるので、中サイズ以上に絞る
    size: "medium,large",
  });
  const res = await ovFetch(`/images/?${params}`);
  if (!res.ok) throw new Error(`Openverse search failed: ${res.status} ${(await res.text()).slice(0, 300)}`);
  const data = (await res.json()) as { results: OpenverseImage[]; page_count: number };
  const results = data.results
    .filter((r) => isAllowedLicense(r.license) && !r.mature)
    .map((r) => ({
      id: r.id,
      title: r.title,
      creator: r.creator,
      thumbnail: `${API}/images/${r.id}/thumb/`,
      width: r.width,
      height: r.height,
      license: r.license,
      licenseVersion: r.license_version,
      sourceUrl: r.foreign_landing_url,
    }));
  return { results, hasMore: page < (data.page_count ?? 0) };
}

export async function getOpenverseImage(id: string): Promise<OpenverseImage | null> {
  if (!isOpenverseId(id)) return null;
  const res = await ovFetch(`/images/${id}/`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Openverse detail failed: ${res.status} ${(await res.text()).slice(0, 300)}`);
  return (await res.json()) as OpenverseImage;
}

export function licenseLabel(license: string | null, version: string | null): string {
  if (!license) return "";
  const l = license.toLowerCase();
  if (l === "cc0") return "CC0 1.0";
  if (l === "pdm") return "Public Domain Mark";
  return `CC ${l.toUpperCase()}${version ? ` ${version}` : ""}`;
}
