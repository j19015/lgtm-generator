// 写真のタグ（猫・犬・鳥など）。ギャラリーのタグの列と、詳細ページ・API で使う。
//
// 誰でも付けられる自由なタグにはしない（荒らしの言葉が一覧に並ぶため。文字を src/captions.ts の決まった中から選ぶのと同じ考え）。
// 決まった語彙の中から、Commons の写真はカテゴリと作品名で自動に付け、管理者が詳細ページで直す。
// 参考: Tenor・GIPHY の「カテゴリ」（運営が決めた語の列を検索の上に並べる）、Unsplash（投稿時に自動でタグを付け、検索に使う）。
//
// 画面からも読むので、DB に触るもの（src/image-tags.ts）と分けておく

// about: タグごとのページ（/tags/cat）の題に使う言い方（「猫の LGTM 画像」「Cat LGTM images」）。検索で打たれる形に寄せる
export const TAGS = [
  { key: "cat", ja: "猫", en: "Cats", aboutJa: "猫", aboutEn: "Cat" },
  { key: "dog", ja: "犬", en: "Dogs", aboutJa: "犬", aboutEn: "Dog" },
  { key: "cute", ja: "かわいい", en: "Cute", aboutJa: "かわいい動物", aboutEn: "Cute animal" },
  { key: "bird", ja: "鳥", en: "Birds", aboutJa: "鳥", aboutEn: "Bird" },
  { key: "animal", ja: "動物", en: "Animals", aboutJa: "動物", aboutEn: "Animal" },
  { key: "sea-life", ja: "海の生き物", en: "Sea life", aboutJa: "海の生き物", aboutEn: "Sea life" },
  { key: "plant", ja: "花・植物", en: "Plants", aboutJa: "花・植物", aboutEn: "Flower & plant" },
  { key: "mushroom", ja: "きのこ", en: "Mushrooms", aboutJa: "きのこ", aboutEn: "Mushroom" },
  { key: "landscape", ja: "風景", en: "Landscapes", aboutJa: "風景", aboutEn: "Landscape" },
  { key: "sky", ja: "空・宇宙", en: "Sky & space", aboutJa: "空・宇宙", aboutEn: "Sky & space" },
  { key: "food", ja: "食べ物", en: "Food", aboutJa: "食べ物", aboutEn: "Food" },
  { key: "vehicle", ja: "乗り物", en: "Vehicles", aboutJa: "乗り物", aboutEn: "Vehicle" },
  { key: "city", ja: "街・建物", en: "Cities", aboutJa: "街・建物", aboutEn: "City" },
] as const;

export type Tag = (typeof TAGS)[number]["key"];

const TAG_KEYS: readonly string[] = TAGS.map((t) => t.key);

export function isTag(v: unknown): v is Tag {
  return typeof v === "string" && TAG_KEYS.includes(v);
}

export function tagLabel(tag: Tag, lang: "ja" | "en"): string {
  const t = TAGS.find((x) => x.key === tag)!;
  return lang === "en" ? t.en : t.ja;
}

// タグごとのページの題（「猫の LGTM 画像」「Cat LGTM images」）
export function tagPageTitle(tag: Tag, lang: "ja" | "en"): string {
  const t = TAGS.find((x) => x.key === tag)!;
  return lang === "en" ? `${t.aboutEn} LGTM images` : `${t.aboutJa}の LGTM 画像`;
}

// タグごとのページを検索に出す最少の枚数。少ないページは中身が薄く、検索エンジンにも評価されにくいので出さない（noindex、sitemap に載せない）
export const MIN_INDEXED_TAG_IMAGES = 8;

// images.tags の形（" cat cute animal "）から、決まった並び（TAGS の順）の配列にする。知らない語は捨てる
export function parseTags(s: string | null | undefined): Tag[] {
  if (!s) return [];
  const set = new Set(s.split(/[\s,]+/));
  return TAGS.map((t) => t.key).filter((k) => set.has(k));
}

// images.tags に入れる形。前後と間に空白を置き、LIKE '% cat %' で 1 語ずつ比べられるようにする
export function formatTags(tags: readonly Tag[]): string {
  const sorted = parseTags(tags.join(" "));
  return sorted.length ? ` ${sorted.join(" ")} ` : "";
}

// 検索欄の 1 語が指すタグ。「猫」「ねこ」「cat」「cats」で cat のタグにも当てる（ギャラリーと MCP の検索）。
// タグの名前（日本語・英語）と、よく打たれる言い方だけ。部分一致にはしない（「猫背」で猫にしない）
const TERM_TAGS: Record<string, Tag> = (() => {
  const m: Record<string, Tag> = {};
  for (const t of TAGS) {
    m[t.ja.toLowerCase()] = t.key;
    m[t.en.toLowerCase()] = t.key;
    m[t.key] = t.key;
  }
  const extra: Record<string, Tag> = {
    ねこ: "cat",
    ネコ: "cat",
    子猫: "cat",
    cat: "cat",
    kitten: "cat",
    kittens: "cat",
    いぬ: "dog",
    イヌ: "dog",
    子犬: "dog",
    dog: "dog",
    puppy: "dog",
    puppies: "dog",
    可愛い: "cute",
    カワイイ: "cute",
    とり: "bird",
    bird: "bird",
    animals: "animal",
    どうぶつ: "animal",
    花: "plant",
    はな: "plant",
    植物: "plant",
    flower: "plant",
    flowers: "plant",
    plants: "plant",
    キノコ: "mushroom",
    茸: "mushroom",
    mushroom: "mushroom",
    fungi: "mushroom",
    景色: "landscape",
    landscape: "landscape",
    scenery: "landscape",
    空: "sky",
    宇宙: "sky",
    sky: "sky",
    space: "sky",
    食べ物: "food",
    たべもの: "food",
    料理: "food",
    乗り物: "vehicle",
    のりもの: "vehicle",
    vehicle: "vehicle",
    街: "city",
    建物: "city",
    city: "city",
    building: "city",
    buildings: "city",
  };
  return { ...m, ...extra };
})();

export function tagForTerm(term: string): Tag | null {
  const k = term.toLowerCase();
  return Object.hasOwn(TERM_TAGS, k) ? TERM_TAGS[k] : null;
}

// ---- 自動で付ける（Commons の写真） ----
//
// 作品名とカテゴリ名（"Category:" を外したもの）を小文字・記号は空白にし、決まった語が「語として」入っているかを見る。
// 語の後ろに s が付いた形（cats）にも当てる。Commons のカテゴリは英語で、作品名がポーランド語などでもカテゴリで拾える。
// 外れても困らないよう、語は意味の取り違えが少ないものに絞る（plane は plane tree、seal は印章にもなるので、
// 前後の語と組にしたものだけ）。間違いは管理者が詳細ページで直す

type Rule = { words: readonly string[]; not?: readonly string[] };

const CUTE_ANIMALS = [
  "kitten",
  "puppy",
  "puppies",
  "otter",
  "sea otter",
  "harbor seal",
  "harbour seal",
  "seal pup",
  "red panda",
  "giant panda",
  "panda",
  "rabbit",
  "bunny",
  "bunnies",
  "hamster",
  "squirrel",
  "chipmunk",
  "hedgehog",
  "meerkat",
  "koala",
  "capybara",
  "penguin",
  "owl",
  "red fox",
  "quokka",
  "duckling",
  "lamb",
  "alpaca",
  "sloth",
  "baby animal",
  "lutra",
  "ailurus",
  "erinaceus",
  "suricata",
  "phoca vitulina",
  "hydrochoerus",
];

const RULES: Record<Exclude<Tag, "cute" | "animal">, Rule> = {
  cat: {
    words: ["cat", "kitten", "felis catus", "felis silvestris catus", "house cat", "domestic cat", "tabby", "tabby cat"],
    not: ["big cat", "big cats", "cat a lot", "cat s eye", "cat s eyes", "cat s paw", "cat ba"],
  },
  dog: {
    words: [
      "dog",
      "puppy",
      "puppies",
      "canis lupus familiaris",
      "canis familiaris",
      "domestic dog",
      "retriever",
      "terrier",
      "spaniel",
      "poodle",
      "corgi",
      "shiba inu",
      "husky",
      "bulldog",
      "dachshund",
      "beagle",
      "chihuahua",
      "shepherd dog",
      "sheepdog",
      "hund",
      "dog breed",
    ],
    not: ["prairie dog", "hot dog", "hot dogs", "raccoon dog", "sea dog", "dog rose", "dog s tooth", "isle of dogs", "sun dog"],
  },
  bird: {
    words: [
      "bird",
      "birds in flight",
      "aves",
      "eagle",
      "hawk",
      "falcon",
      "owl",
      "heron",
      "egret",
      "gull",
      "albatross",
      "parrot",
      "penguin",
      "duck",
      "duckling",
      "goose",
      "geese",
      "swan",
      "sparrow",
      "hummingbird",
      "kingfisher",
      "plover",
      "crane",
      "stork",
      "flamingo",
      "pelican",
      "woodpecker",
      "pigeon",
      "dove",
      "crow",
      "raven",
      "puffin",
      "warbler",
      "nightjar",
      "ardea",
      "haliaeetus",
      "larus",
      "aquila",
      "accipitridae",
      "passeriformes",
    ],
    not: ["bird grasshopper", "bird grasshoppers", "bae hawk", "hawk mk", "black hawk", "crane vessel", "construction crane", "tower crane", "cranes machinery", "f 15 eagle", "lunar module"],
  },
  "sea-life": {
    words: [
      "fish",
      "fishes",
      "jellyfish",
      "whale",
      "dolphin",
      "shark",
      "coral",
      "coral reef",
      "octopus",
      "squid",
      "crab",
      "lobster",
      "starfish",
      "sea star",
      "sea turtle",
      "sea lion",
      "harbor seal",
      "harbour seal",
      "walrus",
      "sea otter",
      "marine life",
      "marine animal",
      "underwater",
      "nudibranch",
      "seahorse",
      "actinopterygii",
      "cnidaria",
      "pinnipedia",
      "phoca vitulina",
    ],
    not: ["fish market", "fish dish", "fish dishes", "fried fish", "grilled fish", "fish and chips", "crab nebula"],
  },
  plant: {
    words: [
      "flower",
      "plant",
      "flora",
      "blossom",
      "bloom",
      "rose",
      "tulip",
      "lily",
      "lilium",
      "orchid",
      "sunflower",
      "cherry blossom",
      "sakura",
      "tree",
      "leaf",
      "leaves",
      "autumn leaves",
      "cactus",
      "cacti",
      "fern",
      "moss",
      "algae",
      "seaweed",
      "rosa",
      "magnoliopsida",
      "angiosperms",
    ],
    not: ["power plant", "power plants", "nuclear plant", "family tree", "rose window", "compass rose", "tree sparrow", "tree swallow", "tree frog", "monte rosa"],
  },
  mushroom: {
    words: [
      "fungi",
      "fungus",
      "mushroom",
      "toadstool",
      "mycena",
      "boletus",
      "agaricus",
      "amanita",
      "macrolepiota",
      "pholiota",
      "polyporus",
      "fomes",
      "russula",
      "cantharellus",
      "chanterelle",
      "sparassis",
      "kuehneromyces",
      "basidiomycota",
      "agaricales",
    ],
  },
  landscape: {
    words: [
      "landscape",
      "mountain",
      "mountains",
      "lake",
      "valley",
      "river",
      "waterfall",
      "beach",
      "beaches",
      "coast",
      "coastline",
      "bay",
      "island",
      "desert",
      "canyon",
      "glacier",
      "volcano",
      "volcanoes",
      "forest",
      "hill",
      "national park",
      "cliff",
      "meadow",
      "fjord",
      "ocean",
      "lagoon",
      "falls",
      "hot spring",
      "geothermal",
      "laguna",
      "gorge",
      "dune",
      "scenery",
    ],
  },
  sky: {
    words: [
      "sky",
      "astronomy",
      "galaxy",
      "galaxies",
      "nebula",
      "nebulae",
      "moon",
      "sun",
      "solar",
      "planet",
      "mars",
      "jupiter",
      "saturn",
      "milky way",
      "aurora",
      "aurora borealis",
      "comet",
      "eclipse",
      "space exploration",
      "spacecraft",
      "rocket",
      "international space station",
      "nasa",
      "coronal mass ejection",
      "sundog",
      "rainbow",
      "cloud",
      "sunset",
      "sunrise",
      "starry sky",
      "night sky",
      "star trails",
      "black hole",
      "messier",
      "spacewalk",
      "astronaut",
      "soyuz",
    ],
    not: ["sun hat", "sun bear", "moon cake", "mooncake", "moon jellyfish", "solar panel", "solar panels", "solar power"],
  },
  food: {
    words: [
      "food",
      "dish",
      "dishes",
      "cuisine",
      "dessert",
      "cake",
      "bread",
      "bun",
      "fruit",
      "vegetable",
      "carrot",
      "pizza",
      "sushi",
      "ramen",
      "noodle",
      "coffee",
      "egg",
      "ice cream",
      "chocolate",
      "cookie",
      "pastry",
      "pastries",
      "breakfast",
      "lunch",
      "dinner",
      "meal",
      "edible fungi",
      "roast",
      "roasted",
      "grilled",
      "fried",
      "peking duck",
      "fish and chips",
      "roast lamb",
      "berry",
      "berries",
      "cheese",
      "soup",
      "salad",
    ],
    not: ["satellite dish", "satellite dishes", "cake stand", "fruit bat", "fruit bats", "fruit fly", "egg laying", "bird egg", "bird eggs"],
  },
  vehicle: {
    words: [
      "aircraft",
      "airplane",
      "aeroplane",
      "airliner",
      "jet",
      "helicopter",
      "train",
      "locomotive",
      "railway",
      "railroad",
      "tram",
      "ship",
      "boat",
      "sailing ship",
      "ferry",
      "car",
      "automobile",
      "bus",
      "buses",
      "bicycle",
      "motorcycle",
      "truck",
      "air force",
      "air show",
      "air tattoo",
    ],
    not: ["jet stream", "water jet", "jet d eau", "boat billed", "cable car museum", "car park", "car parks"],
  },
  city: {
    words: [
      "city",
      "cities",
      "cityscape",
      "skyline",
      "skyscraper",
      "building",
      "architecture",
      "bridge",
      "castle",
      "church",
      "churches",
      "cathedral",
      "temple",
      "tower",
      "street",
      "colosseum",
      "palace",
      "capitol",
      "old town",
      "townscape",
      "night view",
    ],
  },
};

// 比べる形にそろえる。小文字にし、アクセントを外し、英数字以外は空白にして、前後に空白を 1 つ置く
function normalize(s: string): string {
  const plain = s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  return ` ${plain} `;
}

function has(text: string, phrase: string): boolean {
  const p = normalize(phrase).trim();
  return text.includes(` ${p} `) || text.includes(` ${p}s `) || text.includes(` ${p}es `);
}

function hit(text: string, rule: Rule): boolean {
  // 外す言い方（big cats など）は、その部分を消してから見る。同じ写真に「cat」が別にあれば猫になる
  let t = text;
  for (const n of rule.not ?? []) {
    const p = normalize(n).trim();
    for (const form of [p, `${p}s`]) t = t.split(` ${form} `).join("  ");
  }
  return rule.words.some((w) => has(t, w));
}

/**
 * 作品名とカテゴリ名から、付けるタグを決める。
 * categories は "Category:" の有無を問わない。Commons の隠しカテゴリ（ライセンスや撮影機材など）は渡さない
 */
export function tagsFor(input: { title?: string | null; categories?: readonly string[] }): Tag[] {
  const parts = [input.title ?? "", ...(input.categories ?? []).map((c) => c.replace(/^Category:/i, ""))];
  // 1 つの文字列にすると、カテゴリの境目をまたいだ語の組（"cat" + "a lot"）で当たりうるので、区切りを入れてつなぐ。
  // 動物の名前を借りた固有名詞（Owl Nebula、Falcon 9 など）は先に消す
  const text = parts
    .map(normalize)
    .map((t) => NAMES.reduce((acc, re) => acc.replace(re, "  "), t))
    .join(" | ");
  const out = new Set<Tag>();
  for (const [tag, rule] of Object.entries(RULES) as [keyof typeof RULES, Rule][]) {
    if (hit(text, rule)) out.add(tag);
  }
  // 猫・犬と、小さな動物はかわいい。猫・犬・鳥・海の生き物はすべて動物にもまとめる
  const cuteAnimal = hit(text, { words: CUTE_ANIMALS, not: ["fiat panda", "roast lamb", "lamb chop", "lamb chops", "rack of lamb"] });
  if (out.has("cat") || out.has("dog") || cuteAnimal) out.add("cute");
  if (out.has("cat") || out.has("dog") || out.has("bird") || out.has("sea-life") || cuteAnimal || hit(text, ANIMAL)) out.add("animal");
  // 料理の写真（Peking duck、Roast lamb、Fish and chips）は、生き物のタグを付けない
  if (out.has("food") && !out.has("cat") && !out.has("dog")) for (const t of ["bird", "sea-life", "cute", "animal"] as const) out.delete(t);
  // ウサギの子も英語で kitten と呼ぶ（European rabbit kitten）。猫の語が kitten だけなら猫にしない
  if (out.has("cat") && hit(text, { words: ["rabbit", "oryctolagus", "hare", "lepus"] }) && !hit(text, { words: RULES.cat.words.filter((w) => w !== "kitten") })) {
    out.delete("cat");
  }
  // 動物が主役の写真に、背景の「風景」「街」は付けない（Birds of X National Park、Squirrel in ... Quebec city など、カテゴリや作品名に場所が多いため）
  if (out.has("animal")) {
    out.delete("landscape");
    out.delete("city");
  }
  return parseTags([...out].join(" "));
}

// 動物・鳥の名前を借りた固有名詞。比べる前に消す（normalize した形に当てる）
const NAMES: RegExp[] = [
  / (?:cat s paw|[a-z0-9]+) (?=nebula )/g,
  / falcon (?:9|heavy|1) /g,
  / (?:eagle (?:lunar module|lander)|lunar module eagle) /g,
  / uh 60 /g,
];

const ANIMAL: Rule = {
  words: [
    "animal",
    "mammal",
    "mammalia",
    "fauna",
    "wildlife",
    "bear",
    "ursus",
    "deer",
    "lion",
    "tiger",
    "leopard",
    "cheetah",
    "panthera",
    "elephant",
    "giraffe",
    "zebra",
    "monkey",
    "gorilla",
    "chimpanzee",
    "horse",
    "equus",
    "cow",
    "cattle",
    "sheep",
    "goat",
    "pig",
    "wolf",
    "wolves",
    "fox",
    "foxes",
    "vulpes",
    "moose",
    "elk",
    "bison",
    "kangaroo",
    "reptile",
    "lizard",
    "snake",
    "turtle",
    "tortoise",
    "frog",
    "amphibian",
    "insect",
    "butterfly",
    "butterflies",
    "moth",
    "bee",
    "dragonfly",
    "dragonflies",
    "beetle",
    "spider",
    "mantis",
    "grasshopper",
    "crocodile",
    "felidae",
    "canidae",
  ],
  not: ["teddy bear", "teddy bears", "bear market", "rocking horse", "horse chestnut", "horse power", "fiat panda"],
};
