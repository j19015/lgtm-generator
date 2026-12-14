import { defineEnv, string } from "void/env";

export default defineEnv({
  // IP をハッシュにするときのソルト。本番は Worker の Secret に入れる（GitHub secrets の HASH_SALT から）
  HASH_SALT: string().optional(),
});
