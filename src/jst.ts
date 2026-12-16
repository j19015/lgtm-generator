// 日時を日本時間で出す。サーバー（UTC）と画面のどちらで描いても同じ文字になるよう、時間帯を決めて書く
const DATE = new Intl.DateTimeFormat("ja-JP", { timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit" });
const DATE_TIME = new Intl.DateTimeFormat("ja-JP", {
  timeZone: "Asia/Tokyo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

// "2026/12/14"
export function jstDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso.slice(0, 10) : DATE.format(d);
}

const DATE_EN = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Tokyo", year: "numeric", month: "short", day: "numeric" });

// 英語のページ用。"Dec 14, 2026"（日付は日本時間で、jstDate と同じ日になる）
export function jstDateEn(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso.slice(0, 10) : DATE_EN.format(d);
}

// "2026/12/14 09:30"
export function jstDateTime(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso.slice(0, 16).replace("T", " ") : DATE_TIME.format(d);
}

// 日本時間の日付 "2026-12-14"（1 日ごとに数えるときの区切り。routes/api/images/[id]/copy.ts）
export function jstDay(d: Date): string {
  return new Date(d.getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}
