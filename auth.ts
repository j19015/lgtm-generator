// GitHub ログインの設定。AUTH_GITHUB_CLIENT_ID / AUTH_GITHUB_CLIENT_SECRET は Worker の Secret
// （deploy.yml で GitHub の secrets から入れる）。
// まだ入っていないときは GitHub ログインを出さないだけにして、サイトの他の部分は動かし続ける。
import { defineAuth } from "void/auth";

export default defineAuth(({ defaults, env }) => {
  const e = env as Record<string, unknown>;
  const clientId = typeof e.AUTH_GITHUB_CLIENT_ID === "string" ? e.AUTH_GITHUB_CLIENT_ID : "";
  const clientSecret = typeof e.AUTH_GITHUB_CLIENT_SECRET === "string" ? e.AUTH_GITHUB_CLIENT_SECRET : "";
  return {
    ...defaults,
    // メールとパスワードの登録は受け付けない
    emailAndPassword: { enabled: false },
    socialProviders: clientId && clientSecret ? { github: { clientId, clientSecret } } : undefined,
    // ログイン中の確認を、署名付きの Cookie に 5 分置く。ページを移るたびに D1 のセッションを読みに行かない
    // （本番では 1 回の往復が 70〜100ms で、移動が遅く感じる原因の 1 つだった）。ログアウトすると Cookie も消える
    // 中身は暗号化（jwe）して、メールなどを Cookie から読めないようにする
    session: { cookieCache: { enabled: true, maxAge: 5 * 60, strategy: "jwe" } },
    // IP アドレスは保存しない（Better Auth は既定でセッションに IP を残す）
    databaseHooks: {
      session: {
        create: { before: async (session) => ({ data: { ...session, ipAddress: null } }) },
        update: { before: async (session) => ({ data: { ...session, ipAddress: null } }) },
      },
    },
  };
});
