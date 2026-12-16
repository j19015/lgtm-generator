// ギャラリーの検索で比べる文字列（images.search_text の式）。DB の生成列にしておき、検索の式を浅く保つ
// （replace を 70 回ほど重ねるので、WHERE に直に書くと SQLite の式の深さの上限 100 を超えた。第2期 N9）。
// 作品名・作者・投稿者・焼き込んだ文字をつなぎ、小文字にし、記号を空白に、アクセントの付いた文字を素の文字にする。
// 前後に空白を 1 つ足し、「空白＋語」で語の頭から比べられるようにする（"Sea-otter_2" → " sea otter 2 "）。
// この式を変えたら、列を作り直すマイグレーションを足す（drizzle は生成列の式の変更を ALTER にできない）
import { FOLD, SEPARATORS } from "./filter";

const quote = (s: string) => `'${s.replace(/'/g, "''")}'`;

export function searchTextSql(): string {
  let s = "lower(coalesce(source_title, '') || ' ' || coalesce(source_creator, '') || ' ' || coalesce(uploader_name, '') || ' ' || caption)";
  for (const ch of SEPARATORS) s = `replace(${s}, ${quote(ch)}, ' ')`;
  for (const [from, to] of FOLD) s = `replace(${s}, ${quote(from)}, ${quote(to)})`;
  return `(' ' || ${s} || ' ')`;
}
