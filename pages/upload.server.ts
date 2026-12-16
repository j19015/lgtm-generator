import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";
import { uploadQuota } from "../src/upload-quota";

export type Props = InferProps<typeof loader>;

// ログインしている人の、投稿の残り枚数（第2期 U7）。上限のときは送る前に止め、いつから送れるかを出す。
// 投稿を止めた人（第2期 U18）には、フォームの代わりにそのことを出す
export const loader = defineHandler(async () => {
  const user = getUser();
  return { quota: user ? await uploadQuota(user.id) : null };
});

const description = "自分で撮った写真や描いた絵から LGTM 画像を作り、みんなが使えるギャラリーに投稿できます。GitHub でログインして使います。";

export const head = defineHead(() => ({
  title: "手元の写真を投稿する",
  titleTemplate: "%s — lgtmkit",
  meta: [
    { name: "description", content: description },
    { property: "og:title", content: "手元の写真を投稿する — lgtmkit" },
    { property: "og:description", content: description },
  ],
}));
