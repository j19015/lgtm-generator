import { defineHead } from "void";

const description = "lgtm の公開 API の仕様です。画像の一覧・検索・おまかせの1枚を JSON で返します。キーもログインもいりません。";

export const head = defineHead(() => ({
  title: "API",
  titleTemplate: "%s — lgtm",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "API — lgtm" },
    { property: "og:description", content: description },
  ],
}));
