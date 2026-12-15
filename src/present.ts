// 画面・API・Chrome 拡張に返す形。DB の列をそのまま出さない（created_by などは内部用）
import type { images } from "@schema";

type Row = typeof images.$inferSelect;

export type PublicImage = ReturnType<typeof present>;

export function present(r: Row, origin: string) {
  const imageUrl = `${origin}/i/${r.id}.webp`;
  // 一覧に並べる用の小さな画像（400x250）。PR に貼るのは imageUrl
  const thumbUrl = `${origin}/i/${r.id}.thumb.webp`;
  const pageUrl = `${origin}/p/${r.id}`;
  return {
    id: r.id,
    caption: r.caption,
    imageUrl,
    thumbUrl,
    pageUrl,
    width: r.width,
    height: r.height,
    // PR に貼る Markdown。画像を押すと詳細ページ（元画像のクレジットがある）に飛ぶ
    markdown: `[![${r.caption}](${imageUrl})](${pageUrl})`,
    credit:
      r.source !== "upload"
        ? {
            title: r.sourceTitle,
            creator: r.sourceCreator,
            creatorUrl: httpsOnly(r.sourceCreatorUrl),
            sourceUrl: httpsOnly(r.sourceUrl),
            license: r.license,
            licenseUrl: httpsOnly(r.licenseUrl),
          }
        : null,
    // 投稿された画像なら、投稿した人の表示名
    uploader: r.source === "upload" ? { name: r.uploaderName } : null,
    copyCount: r.copyCount,
    createdAt: r.createdAt,
  };
}

// 画面でリンクにする URL は https のものだけ（Commons の値に javascript: などが入っても実行させない）
function httpsOnly(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

export function originOf(url: string): string {
  return new URL(url).origin;
}

// 投稿者本人と管理者向け。審査の状態と、確認前でも URL で貼れるか（linkShareable）も出す
export function presentOwn(r: Row, origin: string) {
  return { ...present(r, origin), status: r.status as ImageStatus, reportCount: r.reportCount, shareable: linkShareable(r) };
}

// URL を知っている人に画像と詳細ページを見せてよいか。
// 公開中のものに加えて、確認待ちでも自動チェックで気になる点が無かった（ai_status が ok）ものは、
// 投稿した本人が PR に貼れるよう「限定公開」として配る。ギャラリー・検索・API・拡張・MCP・サイトマップには出さない。
// 要注意（flagged）やチェックの失敗（error）は、運営者が確認するまで本人と管理者にだけ見せる
export function linkShareable(r: { status: string; aiStatus: string | null }): boolean {
  return r.status === "published" || (r.status === "pending" && r.aiStatus === "ok");
}

// deleted: 投稿者が消したもの（画像は無く、1 日の枚数を数えるために行だけ残す）
export type ImageStatus = "pending" | "published" | "hidden" | "rejected" | "deleted";
