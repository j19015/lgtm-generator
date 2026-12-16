// ギャラリーの絞り込みの条件。画面からも読むので、DB に触るもの（src/gallery.ts）と分けておく
import { type CaptionGroup, isCaptionGroup } from "./captions";
import { isTag, type Tag } from "./tags";

// 言葉は5つ、全体で60文字まで。長い検索は D1 の LIKE を重くするだけなので切る
export const MAX_TERMS = 5;
const MAX_QUERY = 60;

// 探す対象の文字列でも、打たれた言葉でも、空白として扱う記号（src/gallery.ts と同じものを使う）
export const SEPARATORS = ["_", "-", "(", ")", ",", ".", "'", "/"] as const;
const SEPARATOR_RE = /[_\-(),.'\/]/g;

export type Filter = { q: string; caption: CaptionGroup | null; tag: Tag | null };

// 作者名などの、アクセントの付いたラテン文字を素の文字にそろえる表（第2期 N9）。
// 「halun」で「Hałun」に当たるようにする。打たれた言葉（JS）と探す対象（images.search_text、src/search-text.ts）の両方に同じ表を使う。
// SQL では 1 文字ごとに replace を重ね、SQLite の式の深さの上限（100）に当たるので、ヨーロッパの人名でよく使う文字だけに絞る。
// 大文字は名前の頭に来やすいものだけ（SQLite の lower() は ASCII しか小文字にしない。表に無い大文字の Ç・Ñ などや、
// 結合文字で書かれた名前はそのまま残る）。生成列の式の深さは今 81 ほどで、足せるのはあと 15 文字くらい。
// NFKD で分けられない文字（ł・ø・đ・ß など）は手で書く。日本語の濁点などは分けない（この表にある文字だけを替える）。
// 表を変えたら、images.search_text を作り直すマイグレーションが要る（db/schema.ts）
const FOLD_SOURCE = "áàâäãåāąçćčéèêëěęíìîïłñńóòôöõøőśšşúùûüůűýźżžßđğıřæÁÄÅČÉÓÖØŁŚŠÜŽ";
const FOLD_EXTRA: Record<string, string> = { ł: "l", Ł: "l", ø: "o", Ø: "o", đ: "d", ı: "i", ß: "ss", æ: "ae" };
export const FOLD: ReadonlyArray<readonly [string, string]> = Array.from(FOLD_SOURCE, (ch) => {
  const plain = FOLD_EXTRA[ch] ?? ch.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return [ch, plain] as const;
});
const FOLD_MAP = new Map(FOLD);

export function foldAccents(s: string): string {
  let out = "";
  for (const ch of s) out += FOLD_MAP.get(ch) ?? ch;
  return out;
}

export function parseFilter(q: string | undefined, caption: string | undefined, tag?: string | undefined): Filter {
  return {
    // 全角の英数字は半角にそろえる（ｃａｔ → cat）。絵文字の途中で切らないよう、文字単位で切る
    q: Array.from((q ?? "").normalize("NFKC").replace(SEPARATOR_RE, " ").replace(/\s+/g, " ").trim())
      .slice(0, MAX_QUERY)
      .join("")
      .trim(),
    caption: isCaptionGroup(caption) ? caption : null,
    tag: isTag(tag) ? tag : null,
  };
}

export function isFiltered(f: Filter): boolean {
  return f.q !== "" || f.caption !== null || f.tag !== null;
}

// 画面の URL と「もっと見る」の API に付けるクエリ（空のものは付けない）
export function filterParams(f: Filter): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.caption) p.set("caption", f.caption);
  if (f.tag) p.set("tag", f.tag);
  return p.toString();
}

// Commons の作品名は英語が多い。よく探されそうな日本語は英語にも広げる（どちらかに当たれば出す）
export const JA_WORDS: Record<string, string[]> = {
  猫: ["cat", "tabby"],
  ねこ: ["cat", "tabby"],
  ネコ: ["cat", "tabby"],
  子猫: ["kitten"],
  犬: ["dog", "puppy"],
  いぬ: ["dog", "puppy"],
  イヌ: ["dog", "puppy"],
  鳥: ["bird"],
  とり: ["bird"],
  花: ["flower"],
  はな: ["flower"],
  山: ["mountain"],
  海: ["sea", "ocean", "beach"],
  空: ["sky"],
  雪: ["snow"],
  夕日: ["sunset"],
  朝日: ["sunrise"],
  カワウソ: ["otter"],
  ペンギン: ["penguin"],
  フクロウ: ["owl"],
  うさぎ: ["rabbit"],
  ウサギ: ["rabbit"],
  きつね: ["fox"],
  キツネ: ["fox"],
  パンダ: ["panda"],
  ライオン: ["lion"],
  クマ: ["bear"],
  くま: ["bear"],
  リス: ["squirrel"],
  魚: ["fish"],
  馬: ["horse"],
  牛: ["cow", "cattle"],
  ロケット: ["rocket"],
  花火: ["fireworks"],
  桜: ["cherry blossom", "sakura"],
  紅葉: ["autumn leaves", "maple"],
  // ギャラリーに実際にある題材（第2期 N7。英語なら出るのに日本語で 0 件だったもの）
  // 先頭の言葉は /create で Commons を探すときにも使う。seal だけだと印章や封蝋の画像が混ざるので harbor seal を先に
  アザラシ: ["harbor seal", "seal", "phoca", "seehund"],
  あざらし: ["harbor seal", "seal", "phoca", "seehund"],
  滝: ["waterfall"],
  コアラ: ["koala"],
  カピバラ: ["capybara", "hydrochoerus"],
  ハリネズミ: ["hedgehog", "erinaceus"],
  ミーアキャット: ["meerkat", "suricate", "suricata"],
  レッサーパンダ: ["red panda", "ailurus", "kleinerpanda"],
};

// 1語を、同じ意味の言葉に広げる（ギャラリーと MCP の検索で使う）。
// 日本語は英語に広げ、英語は同じ組の英語にも広げる。「ねこ」でも「cat」でも cat・tabby の両方に当たる（G19）。
// 英語から日本語には広げない（作品名はほぼ英語で、D1 の 1 文に渡せる値の数にも限りがあるため）
const EN_SIBLINGS: Map<string, string[]> = (() => {
  const m = new Map<string, Set<string>>();
  for (const list of Object.values(JA_WORDS)) {
    for (const w of list) {
      const set = m.get(w) ?? new Set<string>();
      for (const x of list) set.add(x);
      m.set(w, set);
    }
  }
  return new Map([...m].map(([k, v]) => [k, [...v]]));
})();

export function altsFor(term: string): string[] {
  // constructor や __proto__ などの名前で、Object の持ち物を拾わない
  const ja = Object.hasOwn(JA_WORDS, term) ? JA_WORDS[term] : undefined;
  if (ja) return [term, ...ja];
  const en = EN_SIBLINGS.get(term.toLowerCase());
  return en ? [term, ...en.filter((w) => w !== term.toLowerCase())] : [term];
}

// 写真から作る画面（Commons の検索）に渡す言葉。日本語は英語に置き換える
export function toCommonsQuery(q: string): string {
  return q
    .split(" ")
    .map((w) => JA_WORDS[w]?.[0] ?? w)
    .join(" ");
}
