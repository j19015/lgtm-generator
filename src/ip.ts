// IP をまとめる道具。cloudflare:workers に触らないので、どこからでも読み込める

/** IPv6 は先頭 64 ビット（4 つ目のコロンまで）にまとめる。IPv4 はそのまま */
export function ipPrefix(ip: string | undefined): string {
  if (!ip) return "unknown";
  if (!ip.includes(":")) return ip;
  const full = expandIpv6(ip);
  return full ? `${full.slice(0, 4).join(":")}::/64` : ip;
}

function expandIpv6(ip: string): string[] | null {
  const [head, tail] = ip.split("::");
  if (ip.split("::").length > 2) return null;
  const left = head ? head.split(":") : [];
  const right = tail !== undefined && tail ? tail.split(":") : [];
  // IPv4 を埋め込んだ形（::ffff:1.2.3.4）は IPv4 として扱う
  const last = right.at(-1) ?? left.at(-1) ?? "";
  if (last.includes(".")) return null;
  const missing = 8 - left.length - right.length;
  if (tail === undefined ? left.length !== 8 : missing < 0) return null;
  const groups = [...left, ...Array(tail === undefined ? 0 : missing).fill("0"), ...right];
  return groups.map((g) => (g || "0").toLowerCase().replace(/^0+(?=.)/, ""));
}
