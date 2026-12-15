// 回数の制限。Cloudflare の Rate Limiting binding（void.config.ts の cloudflare.ratelimits）で数える。
//
// - 数えるのは Cloudflare の拠点ごとで、おおよその数（厳密な上限ではない）。荒らしや暴走を止めるためのもの
// - 鍵は IP のソルト付きハッシュ（IP は保存しない）。IPv6 は /64 までを同じ人とみなす
//   （1 台に /64 が配られるのがふつうで、下の桁を変えるだけで別人になれてしまうため）
// - binding が無いとき（古い設定・テスト）は止めずに通す
import { env } from "cloudflare:workers";

export type LimitName = "LIMIT_READ" | "LIMIT_WRITE" | "LIMIT_CREATE";

type Limiter = { limit(opts: { key: string }): Promise<{ success: boolean }> };

// void.config.ts の ratelimits と同じ値。429 の Retry-After と /docs/api の説明に使う
export const LIMITS: Record<LimitName, { limit: number; period: number }> = {
  LIMIT_READ: { limit: 120, period: 60 },
  LIMIT_WRITE: { limit: 30, period: 60 },
  LIMIT_CREATE: { limit: 6, period: 60 },
};

/** 決まりを超えていれば true。binding が無い・失敗したときは false（通す） */
export async function overLimit(name: LimitName, key: string): Promise<boolean> {
  const limiter = (env as unknown as Partial<Record<LimitName, Limiter>>)[name];
  if (!limiter) return false;
  try {
    const { success } = await limiter.limit({ key });
    return !success;
  } catch (err) {
    console.error("[limits] limiter failed", err instanceof Error ? err.message : err);
    return false;
  }
}

/** どの決まりで数えるか。数えないものは null */
export function limitFor(method: string, path: string): LimitName | null {
  if (path === "/mcp") return method === "POST" ? "LIMIT_READ" : null;
  if (!path.startsWith("/api/")) return null;
  // CSP 違反の報告はブラウザが自動で送る。コピーや報告の回数（LIMIT_WRITE）を使い切らないよう、読み取りの枠で数える
  if (path === "/api/csp-report") return "LIMIT_READ";
  // ログインまわり（/api/auth/*）も数える。Better Auth の制限は Worker のインスタンスごとのメモリで、弱いため
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return "LIMIT_READ";
  // 新しく画像を作るもの（Images の変換と、投稿なら Workers AI も使う）
  if (method === "POST" && (path === "/api/images" || path === "/api/uploads")) return "LIMIT_CREATE";
  return "LIMIT_WRITE";
}
