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
  };
});
