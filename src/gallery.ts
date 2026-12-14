// ギャラリーの絞り込み。画面（pages/index.server.ts）と API（GET /api/images）で同じ条件を使う
import { images } from "@schema";
import { and, eq, inArray, or, sql, type SQL } from "void/db";
import { CAPTION_GROUPS } from "./captions";
import { altsFor, type Filter, MAX_TERMS, SEPARATORS } from "./filter";


function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (m) => `\\${m}`);
}

// 探す対象の文字列。作品名・作者・投稿者・焼き込んだ文字をつなぎ、小文字にして記号を空白にする。
// 前に空白を1つ足し、「空白＋語」で語の頭から比べられるようにする（"Sea-otter_2" → " sea otter 2"）。
// 記号は SQL に直に書く。D1 は1つの文に渡せる値が100個までなので、値は言葉の分だけにする
const HAYSTACK = (() => {
  let s: SQL = sql`lower(coalesce(${images.sourceTitle}, '') || ' ' || coalesce(${images.sourceCreator}, '') || ' ' || coalesce(${images.uploaderName}, '') || ' ' || ${images.caption})`;
  for (const ch of SEPARATORS) {
    s = sql`replace(${s}, ${sql.raw(`'${ch === "'" ? "''" : ch}'`)}, ' ')`;
  }
  return sql`(' ' || ${s} || ' ')`;
})();

// 1語が、作品名・作者・投稿者・焼き込んだ文字のどれかに当たるか。大文字と小文字は区別しない。
// 英数字の語は語の頭から比べる（otter は "Sea-otter" に当たり、cat は作者名の "Cate" に当たらない）。
// 日本語などは語の区切りが無いので部分一致にする
function termMatches(term: string): SQL {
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
