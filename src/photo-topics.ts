// 自動で集める写真・「作る」で選べる写真から、LGTM（PR の承認のお祝い）に向かない題材を外す。
//
// 2026-12-16: 新着の先頭に、奴隷船の絵・猫に半分食べられたネズミ・魔女裁判の版画・戦争の絵が並んだ。
// Commons の Featured pictures は「写真として優れている」で選ばれていて、明るい題材かどうかは見ていない。
//
// GIPHY が禁止キーワードの一覧で検索結果を止めているのにならい、作品名と Commons のカテゴリ名を言葉で見る。
// カテゴリは「Slave ships」「Salem witch trials」「Predation」のように題材をはっきり書くので、作品名より確か。
// 言葉は単語の頭で比べる（"war" で "Warbler" や "Stewart" を外さないよう、"war" は単語全体で比べる）。
// 美術作品そのものは外さない（風景画や地図はギャラリーでも使われている）。

// 単語全体で比べる言葉（短くて、ほかの単語の一部になりやすいもの）
const WORDS = ["war", "wars", "gun", "guns", "dead", "death", "kill", "killed", "blood", "gore", "bomb", "bombs", "nazi", "grave", "graves", "tomb", "tombs"];
// 「猛禽類（Birds of prey）」や「狩猟犬（Hunting dogs）」のカテゴリは鳥や犬の写真に広く付くので、prey・hunting は入れない

// 単語の頭で比べる言葉（複数形や -ing も外す）
const PREFIXES = [
  // 奴隷・差別・迫害
  "slave", "slavery", "negreiro", "escrav", "esclav", "sklave", "racis", "holocaust", "genocid", "lynch", "witch trial", "witchcraft", "persecution",
  // 戦争・武器・暴力
  "battle", "warfare", "military", "army", "soldier", "weapon", "firearm", "rifle", "artillery", "massacre", "execution", "torture", "terroris", "invasion", "gulf war", "civil war", "world war", "desert storm",
  "sherman's march", "combat", "violence", "murder", "assassinat",
  // 死・遺体・けが
  "corpse", "carcass", "cadaver", "carrion", "dying", "deceased", "mortuar", "funeral", "gravestone", "graveyard", "tombstone", "cemeter", "skull", "skeleton", "human remains", "injur", "wound", "surgery", "autops",
  // 捕食・屠殺（野生の動物の写真に多い）
  "predation", "partially eaten", "eaten by", "slaughter", "butcher", "roadkill", "dead animal",
  // 監獄・犯罪・災害
  "prison", "prisoner", "crime", "disaster", "shipwreck", "famine", "epidemic",
];

// 上の言葉を含むが、題材としては問題ない名前（地名など）。比べる前に消しておく
const HARMLESS = /\b(?:death valley|dead sea|dead vlei|war memorial park)\b/gi;

function pattern(): RegExp {
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const words = WORDS.map(esc).join("|");
  const prefixes = PREFIXES.map(esc).join("|");
  // \b は英字の境目。Commons のカテゴリは英語が多い。作品名のほかの言語は negreiro・esclav などで拾う
  return new RegExp(`\\b(?:(?:${words})\\b|(?:${prefixes}))`, "i");
}

const UNSUITABLE = pattern();

/** 作品名やカテゴリ名に、LGTM に向かない題材の言葉が入っていれば、その言葉を返す */
export function unsuitableTopic(texts: (string | null | undefined)[]): string | null {
  for (const t of texts) {
    if (!t) continue;
    const m = t.replace(/_/g, " ").replace(HARMLESS, " ").match(UNSUITABLE);
    if (m) return m[0];
  }
  return null;
}
