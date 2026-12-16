// ギャラリーの絞り込み。画面（pages/index.server.ts）と API（GET /api/images）で同じ条件を使う
import { images } from "@schema";
import { and, eq, inArray, or, sql, type SQL } from "void/db";
import { CAPTION_GROUPS } from "./captions";
import { altsFor, type Filter, foldAccents, MAX_TERMS } from "./filter";


function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (m) => `\\${m}`);
}

// 探す対象の文字列は images.search_text（生成列、src/search-text.ts）。
// 作品名・作者・投稿者・焼き込んだ文字をつなぎ、小文字・記号は空白・アクセントは外した形で、前後に空白が 1 つある
const HAYSTACK = sql`${images.searchText}`;

// 1語が、作品名・作者・投稿者・焼き込んだ文字のどれかに当たるか。大文字と小文字は区別しない。
// 英数字の語は語の頭から比べる（otter は "Sea-otter" に当たり、cat は作者名の "Cate" に当たらない）。
// 日本語などは語の区切りが無いので部分一致にする
function termMatches(typed: string): SQL {
  // 打たれた言葉もアクセントを外す（「Hałun」でも「halun」でも同じ結果に）
  const term = foldAccents(typed);
  const alts = altsFor(term);
  // 広げた英語は複数形（語尾に s）にも当てる（cat → cats）
  const words = alts.flatMap((alt, i) => (i > 0 && /^[a-z ]+$/i.test(alt) ? [alt, `${alt}s`] : [alt]));
  return or(
    ...words.map((alt, i) => {
      // SQLite の lower() は ASCII しか小文字にしないので、ほかの文字は打たれたまま比べる
      const ascii = /^[\x20-\x7e]+$/.test(alt);
      // 広げた言葉（2つ目から）は語の終わりまで比べる。cat が caterpillar に、sea が seal に当たらないように
      const tail = i === 0 ? "%" : " %";
      const pattern = ascii ? `% ${escapeLike(alt.toLowerCase())}${tail}` : `%${escapeLike(alt)}%`;
      return sql`${HAYSTACK} LIKE ${pattern} ESCAPE '\\'`;
    }),
  )!;
}

// 公開中の画像のうち、絞り込みに合うもの。言葉が複数あれば、すべてに合うものだけ
export function whereFor(f: Filter): SQL {
  const conds: SQL[] = [eq(images.status, "published")];
  if (f.caption) conds.push(inArray(images.caption, [...CAPTION_GROUPS[f.caption].captions]));
  const terms = f.q ? [...new Set(f.q.split(" "))].slice(0, MAX_TERMS) : [];
  for (const t of terms) conds.push(termMatches(t));
  return and(...conds)!;
}
