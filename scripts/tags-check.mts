// src/tags.ts の自動のタグ付けを、例で確かめる。
// 実行: node --experimental-strip-types scripts/tags-check.mts（Node 24）
// 決め方を変えたら、ここに例を足す。期待するタグはすべて書く（足りないもの・余計なもの、どちらもずれとして数える）
import { tagsFor, type Tag } from "../src/tags.ts";

type Case = [title: string, categories: string[], expected: Tag[]];

const cases: Case[] = [
  // 作品名が英語でなくても、カテゴリで拾う
  ["Kot domowy w trawie", ["Cats in Poland"], ["cat", "cute", "animal"]],
  ["Grønlandshund in Sisimiut (7)", ["Greenland Dog"], ["dog", "cute", "animal"]],
  ["Ведмідь у лісі", ["Ursus arctos in Ukraine", "Forests of Ukraine"], ["animal"]],
  ["Sea otter", ["Enhydra lutris"], ["cute", "animal", "sea-life"]],
  ["Snowy owl", [], ["cute", "bird", "animal"]],
  ["Andromeda Galaxy (with h-alpha)", [], ["sky"]],
  ["The Colosseum", [], ["city"]],
  ["Lake Bled", [], ["landscape"]],
  ["Cardamom buns", [], ["food"]],
  ["Edible fungi in basket", [], ["mushroom", "food"]],
  ["Hundsrose (Juni 2025)", ["Rosa canina"], ["plant"]],
  // 動物の名前を借りた天体・乗り物・地名
  ["Cat's Paw Nebula", [], ["sky"]],
  ["Owl Nebula", [], ["sky"]],
  ["Crab Nebula", [], ["sky"]],
  ["Falcon 9 launch", [], []],
  ["UH-60 Black Hawk", [], []],
  ["Finnish Air Force BAE Hawk Mk.66", ["Royal International Air Tattoo 2024"], ["vehicle"]],
  ["Apollo 11 Lunar Module Eagle", [], []],
  ["Isle of Dogs", [], []],
  ["Fiat Panda", [], []],
  ["Cranes (machinery)", [], []],
  ["Halloween Sundog", ["Sundogs"], ["sky"]],
  // 料理に生き物のタグを付けない
  ["Roast lamb", [], ["food"]],
  ["Peking duck", [], ["food"]],
  ["Fish and chips", [], ["food"]],
  // 動物の名前の中の木・太陽・ボートで、植物・空・乗り物にしない
  ["Eurasian tree sparrow", [], ["bird", "animal"]],
  ["Sun bear", [], ["animal"]],
  ["Boat-billed heron", [], ["bird", "animal"]],
  ["Moon jellyfish", [], ["animal", "sea-life"]],
  // 動物の写真に、場所のカテゴリから風景を付けない
  ["Red fox in forest", ["Forests of Germany"], ["cute", "animal"]],
  ["Lion", ["Big cats", "Panthera leo"], ["animal"]],
  ["Erdfunkstelle Fuchsstadt", ["Satellite dishes in Germany"], []],
  // 本番で見つかった誤り（2026-12-16）
  ["European rabbit (Oryctolagus cuniculus) kitten", [], ["cute", "animal"]],
  ["American Bird Grasshopper", [], ["animal"]],
  ["Squirrel in Jardin botanique Roger-Van den Hende, Quebec city", [], ["cute", "animal"]],
  ["Golden tabby and white kitten n01", [], ["cat", "cute", "animal"]],
  ["Black hole - Messier 87", [], ["sky"]],
  ["Piers Sellers spacewalk", [], ["sky"]],
  ["Preparing and slicing carrots", [], ["food"]],
  ["Marine algae in Gullmarsfjorden", [], ["plant"]],
  ["Salto del Angel", ["Angel Falls"], ["landscape"]],
  ["Small sun dog in cumulus", [], ["sky"]],
];

let ng = 0;
for (const [title, categories, expected] of cases) {
  const got = tagsFor({ title, categories });
  if (got.length !== expected.length || !expected.every((t) => got.includes(t))) {
    ng++;
    console.log(`${title}: ${got.join(",") || "（なし）"}（期待: ${expected.join(",") || "なし"}）`);
  }
}
console.log(ng ? `${ng} 件ずれています` : `ok（${cases.length} 件）`);
process.exit(ng ? 1 : 0);
