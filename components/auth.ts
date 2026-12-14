import { auth } from "void/client";

// GitHub でログインし、終わったら next に戻る（同じサイトの中のパスだけ）
export function signInWithGitHub(next = window.location.pathname) {
  const callbackURL = next.startsWith("/") && !next.startsWith("//") ? next : "/";
  return auth.signIn.social({ provider: "github", callbackURL });
}

export async function signOut() {
  await auth.signOut();
  window.location.href = "/";
}
