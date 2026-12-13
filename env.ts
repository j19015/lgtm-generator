import { defineEnv, string } from "void/env";

export default defineEnv({
  // IP をハッシュにするときのソルト。本番は `void secret put HASH_SALT` で入れる
  HASH_SALT: string().optional(),
});
