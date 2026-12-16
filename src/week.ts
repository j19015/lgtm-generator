// 週間ランキングの「週」。日本時間の月曜から日曜までを 1 週とし、月曜の日付（YYYY-MM-DD）で呼ぶ。
// 決まった区切りにするのは、Product Hunt の週間や Billboard のチャートと同じく、週ごとの結果を後から同じ URL で見返せるようにするため
// （直近 7 日の移動窓だと、X で告知したあとに中身が変わってしまう）
import { jstDay } from "./jst";

const DAY_MS = 24 * 60 * 60 * 1000;

// 集計を始めた週。これより前の週のページは作らない（前の週への矢印もここで止める）
export const FIRST_WEEK = "2026-12-14";

// その時刻を含む週の月曜（日本時間）
export function weekOf(d: Date): string {
  const day = jstDay(d);
  const t = Date.parse(`${day}T00:00:00Z`);
  // getUTCDay: 日曜 0〜土曜 6。月曜まで戻す日数
  const back = (new Date(t).getUTCDay() + 6) % 7;
  return new Date(t - back * DAY_MS).toISOString().slice(0, 10);
}

// 週をずらす（-1 で前の週）
export function shiftWeek(week: string, n: number): string {
  return new Date(Date.parse(`${week}T00:00:00Z`) + n * 7 * DAY_MS).toISOString().slice(0, 10);
}

// URL の週として正しいか（月曜の日付で、集計を始めた週から今週まで）
export function isWeek(v: unknown, now = new Date()): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const t = Date.parse(`${v}T00:00:00Z`);
  if (Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== v || new Date(t).getUTCDay() !== 1) return false;
  return v >= FIRST_WEEK && v <= weekOf(now);
}

// 週の最後の日（日曜）
export function weekEnd(week: string): string {
  return new Date(Date.parse(`${week}T00:00:00Z`) + 6 * DAY_MS).toISOString().slice(0, 10);
}

// "12/14〜12/20" / "Dec 14 – 20"。year を付けると "2026/12/14〜12/20" / "Dec 14 – 20, 2026"（ページの題。年をまたいでも同じ題にならないように）
export function weekLabel(week: string, lang: "ja" | "en", year = false): string {
  const [, m1, d1] = week.split("-").map(Number);
  const [, m2, d2] = weekEnd(week).split("-").map(Number);
  const y = week.slice(0, 4);
  if (lang === "ja") return `${year ? `${y}/` : ""}${m1}/${d1}〜${m2}/${d2}`;
  const mon = (m: number) => ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1];
  const s = m1 === m2 ? `${mon(m1)} ${d1} – ${d2}` : `${mon(m1)} ${d1} – ${mon(m2)} ${d2}`;
  return year ? `${s}, ${y}` : s;
}
