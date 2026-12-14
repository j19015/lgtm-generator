import { ipPrefix } from "./ip";

// 画像の ID。URL に出るので短く、紛らわしい文字（0/O, 1/l/I）を除いた 10 文字
const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

export function newId(): string {
  const buf = crypto.getRandomValues(new Uint8Array(10));
  let s = "";
  for (const b of buf) s += CHARS[b % CHARS.length];
  return s;
}

export function isImageId(v: unknown): v is string {
  return typeof v === "string" && /^[A-HJ-NP-Za-km-z2-9]{10}$/.test(v);
}

// IP をそのまま残さず、ソルト付きのハッシュにする（連投の制限と通報の重複を数えるためだけに使う）。
// IPv6 は /64 にまとめてから（下の桁を変えるだけで別人として数えられないように。src/ip.ts）
export async function clientHash(ip: string | undefined, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${ipPrefix(ip)}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}
