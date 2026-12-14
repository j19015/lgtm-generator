import { defineEnv, string } from "void/env";

export default defineEnv({
  // IP をハッシュにするときのソルト。本番は Worker の Secret に入れる
  HASH_SALT: string().optional(),
  // Openverse に登録したクライアント。無いと匿名で呼び、本番では 429 になりやすい
  OPENVERSE_CLIENT_ID: string().optional(),
  OPENVERSE_CLIENT_SECRET: string().optional(),
});
