import { auth } from "void/client";
import { pageLang } from "./i18n";

// GitHub でログインし、終わったら next に戻る（同じサイトの中のパスだけ）
export function signInWithGitHub(next = window.location.pathname) {
  const callbackURL = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  return auth.signIn.social({ provider: "github", callbackURL });
}

export async function signOut() {
  await auth.signOut();
  // ログアウトしたら、いまの言語のトップへ
  window.location.href = pageLang() === "en" ? "/en" : "/";
}
