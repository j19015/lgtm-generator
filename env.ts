import { defineEnv, string } from "void/env";

export default defineEnv({
  // IP をハッシュにするときのソルト。本番は Worker の Secret に入れる（GitHub secrets の HASH_SALT から）
  HASH_SALT: string().optional(),
  // GitHub ログイン用の OAuth App（auth.ts で読む）。void secret put は env.ts に書いたものしか受け付けない
  AUTH_GITHUB_CLIENT_ID: string().optional(),
  AUTH_GITHUB_CLIENT_SECRET: string().optional(),
});
