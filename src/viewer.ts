// いま見ている人（ログインしていれば GitHub のユーザー）と、審査ができる管理者かどうか。
import { env } from "cloudflare:workers";
import { accountTable } from "@auth-schema";
import { images } from "@schema";
import { getUser } from "void/auth";
import { and, count, db, eq, inArray } from "void/db";

// reviewCount: 管理者がページを開いたときだけ。確認待ちと非公開（報告が重なったもの）の件数。ナビの「審査」に添える（M10）
export type Viewer = { id: string; name: string; image: string | null; isAdmin: boolean; reviewCount?: number };

function adminGithubIds(): string[] {
  const raw = (env as unknown as { ADMIN_GITHUB_IDS?: string }).ADMIN_GITHUB_IDS ?? "";
  return raw.split(",").map((s) => s.trim()).filter(Boolean);
}

// 管理者は void.config.ts の ADMIN_GITHUB_IDS（GitHub の数字のユーザー ID）で決める。
// 表示名やメールは本人が変えられるので使わない
export async function isAdminUser(userId: string): Promise<boolean> {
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

// 審査を待っている件数（images_status_created の索引で、該当する行だけを読む）
export async function countReviews(): Promise<number> {
  const [{ n }] = await db
    .select({ n: count() })
    .from(images)
    .where(inArray(images.status, ["pending", "hidden"]));
  return n;
}
