// 自動で集める写真・「作る」で選べる写真から、LGTM（PR の承認のお祝い）に向かない題材を外す。
//
// 2026-12-16: 新着の先頭に、奴隷船の絵・猫に半分食べられたネズミ・魔女裁判の版画・戦争の絵が並んだ。
// Commons の Featured pictures は「写真として優れている」で選ばれていて、明るい題材かどうかは見ていない。
//
// GIPHY が禁止キーワードの一覧で検索結果を止めているのにならい、作品名・ファイル名・Commons のカテゴリ名を言葉で見る。
// カテゴリは「Slave ships」「Salem witch trials」「Predation」のように題材をはっきり書くので、作品名より確か。
//
// 誤って外さないための決まり:
// - 言葉は単語全体で比べ、付けてよい語尾も決めておく（"crime" で Crimea、"rifle" で Riflebird を外さない）
// - 動植物の名前に多い言葉（dead・death・blood・carrion・soldier・army・military・skull など）は単独では使わず、
//   「dead animals」「death penalty」のような言い回しで比べる（Dead trees、Death cap、Blood moon、Carrion crow、
//   Soldier beetles、Military macaw を外さない）
// - 美術作品そのものは外さない（風景画や古地図はギャラリーでも使われている）
// 例は scripts/photo-topics-check.mts で確かめる。言葉を変えたら、そこにも例を足す。

// 単語全体で比べる言葉。() の中は付けてよい語尾
const TERMS = [
  // 奴隷・差別・迫害
  "slave(?:s|ry| trade| ship| ships| market| markets)?", "negreiro", "escrav\\w*", "esclav\\w*", "sklave\\w*", "racism", "racist", "holocaust", "genocides?",
  "lynch(?:ing|ings|ed)", "witch trials?", "witch hunts?", "persecutions?", "apartheid", "concentration camps?", "nazis?", "swastikas?", "ku klux klan",
  // 戦争・武器・暴力
  "wars?", "warfare", "warships?", "battles?", "battlefields?", "battle of", "combat", "combat aircraft", "military operations?", "soldiers",
  "weapons?", "firearms?", "guns?", "handguns?", "rifles", "pistols?", "revolvers?", "shotguns?", "cannons?", "artillery", "ammunition", "bullets?",
  "grenades?", "landmines?", "missiles?", "bomb(?:s|ing|ings|ers|ed)?", "explosions?", "massacres?", "executions?", "executed", "gallows", "guillotines?",
  "tortures?", "tortured", "terrorism", "terrorists?", "invasions?", "desert storm", "sherman's march", "violence", "violent", "murders?", "murdered",
  "assassinations?", "riots?", "fights?", "bullfight(?:s|ing)?", "cockfight(?:s|ing)?",
  // 死・遺体・けが
  "dead (?:animals?|birds?|fish|mammals?|bod(?:y|ies)|people|persons?|deer|cats?|dogs?)", "deaths", "death penalty", "death of", "death camps?",
  "corpses?", "carcass(?:es)?", "cadavers?", "killed", "killing", "killings", "dying (?:animals?|people|man|woman)", "deceased", "funerals?",
  "burials?", "coffins?", "gravestones?", "graveyards?", "tombstones?", "cemeter(?:y|ies)", "ossuar(?:y|ies)", "catacombs?", "human remains",
  "human skulls?", "human skeletons?", "injur(?:y|ies|ed)", "wounds", "wounded", "bloodshed", "bleeding", "blood agar", "surgery", "surger(?:ies)", "autops(?:y|ies)",
  "suicides?", "accidents?", "crashes", "car crash", "plane crash",
  // 捕食・屠殺（野生の動物の写真に多い）
  "predation", "partially eaten", "eaten by", "eating (?:a |an )?(?:mouse|mice|rat|rats|bird|birds|fish|prey|insect|insects)", "with prey", "killed by",
  "slaughter(?:ed|ing|house|houses)?", "butchery", "butchering", "roadkill", "hunting scenes?", "trophy hunting",
  // 監獄・犯罪・災害
  "prisoners?", "prisons", "prison cells?", "crimes?", "crime scenes?", "disasters?", "shipwrecks?", "famines?", "epidemics?",
  // 性的なもの
  "nud(?:e|es|ity)", "erotic\\w*", "naked",
];

// 上の言葉に当たるが、題材としては問題ない名前（地名など）。比べる前に消しておく
const HARMLESS = /\b(?:great slave lake|slave lake|slave river|gun hill|war memorial(?: opera house| park)?|execution rocks|volcanic bombs?|lava bombs?|battle creek|battle mountain|funeral cockatoos?|murder of crows|slaughter beach|execution(?= \(computing\)))\b/gi;

const UNSUITABLE = new RegExp(`\\b(?:${TERMS.join("|")})\\b`, "i");

/** 作品名やカテゴリ名に、LGTM に向かない題材の言葉が入っていれば、その言葉を返す */
export function unsuitableTopic(texts: (string | null | undefined)[]): string | null {
  for (const t of texts) {
    if (!t) continue;
    const m = t.replace(/_/g, " ").replace(/[’‘]/g, "'").replace(HARMLESS, " ").match(UNSUITABLE);
    if (m) return m[0];
  }
  return null;
}
