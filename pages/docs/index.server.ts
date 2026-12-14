import { defineHead } from "void";

const description = "lgtm の LGTM 画像を、自分の道具や AI のエージェントから使う方法をまとめています。";

export const head = defineHead(() => ({
  title: "開発者向け",
  titleTemplate: "%s — lgtm",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "開発者向け — lgtm" },
    { property: "og:description", content: description },
  ],
}));
