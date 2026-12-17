// いま見ている人（ログインしていれば GitHub のユーザー）と、審査ができる管理者かどうか。
import { env } from "cloudflare:workers";
import { accountTable } from "@auth-schema";
import { images } from "@schema";
import { getUser } from "void/auth";
import { and, count, db, eq, inArray, isNull, ne, or } from "void/db";
import { TOPIC_REASON } from "./reject-reasons";

// reviewCount: 管理者がページを開いたときだけ。確認待ちと非公開（報告が重なったもの）の件数。ナビの「審査」に添える（M10）
export type Viewer = { id: string; name: string; image: string | null; isAdmin: boolean; reviewCount?: number };

function adminGithubIds(): string[] {
  const raw = (env as unknown as { ADMIN_GITHUB_IDS?: string }).ADMIN_GITHUB_IDS ?? "";
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

// 管理者は void.config.ts の ADMIN_GITHUB_IDS（GitHub の数字のユーザー ID）で決める。
// 表示名やメールは本人が変えられるので使わない
// ページを移るたびに D1 へ聞きに行くと、1 回ごとに往復の時間（本番で 70〜100ms）がかかる。
// 答えは Worker の中（isolate ごと）に少しのあいだ覚えておく。管理者かどうかは GitHub の ID で決まり、まず変わらない
const ADMIN_TTL_MS = 10 * 60 * 1000;
const adminCache = new Map<string, { value: boolean; until: number }>();

// 書き込み（審査の操作）では fresh を付けて、覚えた値を使わずに確かめる
export async function isAdminUser(userId: string, opts?: { fresh?: boolean }): Promise<boolean> {
  const hit = opts?.fresh ? undefined : adminCache.get(userId);
  if (hit && hit.until > Date.now()) return hit.value;
  const value = await lookupAdmin(userId);
  if (adminCache.size > 1000) adminCache.clear();
  adminCache.set(userId, { value, until: Date.now() + ADMIN_TTL_MS });
  return value;
}

async function lookupAdmin(userId: string): Promise<boolean> {
  const ids = adminGithubIds();
  if (ids.length === 0) return false;
  const acc = await db
    .select({ accountId: accountTable.accountId })
    .from(accountTable)
    .where(and(eq(accountTable.userId, userId), eq(accountTable.providerId, "github")))
    .get();
  return !!acc && ids.includes(acc.accountId);
}

export async function getViewer(): Promise<Viewer | null> {
  const user = getUser();
  if (!user) return null;
  return { id: user.id, name: user.name, image: user.image ?? null, isAdmin: await isAdminUser(user.id) };
}

// 審査を待っている件数（images_status_created の索引で、該当する行だけを読む）。
// ナビの数字なので、30 秒は覚えた値を使う。審査で件数が変わったら forgetReviewCount() で捨てる
const REVIEW_TTL_MS = 30 * 1000;
let reviewCache: { value: number; until: number } | null = null;

export function forgetReviewCount(): void {
  reviewCache = null;
}

export async function countReviews(): Promise<number> {
  if (reviewCache && reviewCache.until > Date.now()) return reviewCache.value;
  const value = await queryReviewCount();
  reviewCache = { value, until: Date.now() + REVIEW_TTL_MS };
  return value;
}

async function queryReviewCount(): Promise<number> {
  const [{ n }] = await db
    .select({ n: count() })
    .from(images)
    .where(reviewWhere());
  return n;
}

// 審査で人が見るもの: 確認待ちと、報告などで隠れたもの。題材で自動的に隠したもの（TOPIC_REASON）は数えない
export function reviewWhere() {
  return or(eq(images.status, "pending"), and(eq(images.status, "hidden"), or(isNull(images.rejectReason), ne(images.rejectReason, TOPIC_REASON))));
}
