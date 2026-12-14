// GET /.well-known/security.txt  脆弱性の連絡先（RFC 9116）。中身は SECURITY.md と合わせる。
// Expires は必須で、過ぎると無効になる。置きっぱなしで切れないよう、配るたびに 180 日先を書く。
// そのぶん「中身が古い」ことは Expires では伝わらないので、連絡先を変えたら SECURITY.md と一緒にここを直す
import { defineHandler } from "void";
import { siteUrl } from "../../src/site";

const REPO = "https://github.com/j19015/lgtmkit";

export const GET = defineHandler((c) => {
  const base = siteUrl(new URL(c.req.url).origin);
  const expires = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000);
  expires.setUTCHours(0, 0, 0, 0);
  const body = [
    "Contact: mailto:support@lgtmkit.com",
    `Contact: ${REPO}/security/advisories/new`,
    `Expires: ${expires.toISOString().replace(".000Z", "Z")}`,
    "Preferred-Languages: ja, en",
    `Canonical: ${base}/.well-known/security.txt`,
    `Policy: ${REPO}/blob/main/SECURITY.md`,
    "",
  ].join("\n");
  return c.text(body, 200, { "Cache-Control": "public, max-age=86400" });
});
